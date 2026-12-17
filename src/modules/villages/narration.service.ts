import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { villagesService } from './villages.service';

const MAX_CACHE_ENTRIES = 100;
const narrationCache = new Map<string, Buffer>();

export function cleanNarrationText(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#]/g, ' ')
    .replace(/[•·|]/g, ', ')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.{2,}/g, '.')
    .trim();
}

export interface NarrationVillageInput {
  name: string;
  district?: string | null;
  province?: string | null;
  region?: string | null;
  category?: string | null;
  heritage_age?: string | null;
  short_description?: string | null;
  overview?: string | null;
  cultural_meaning?: string | null;
  craft_steps?: Array<{
    step_order?: number;
    title?: string | null;
    short_label?: string | null;
  }>;
  artisans?: Array<{
    attribution_name?: string | null;
    honorific_title?: string | null;
    years_of_craft?: number | null;
  }>;
}

export function buildVillageNarrationScript(
  village: NarrationVillageInput
): string {
  const parts: string[] = [];

  const name = cleanNarrationText(village.name);
  const district = cleanNarrationText(village.district);
  const province = cleanNarrationText(village.province);
  const region = cleanNarrationText(village.region);

  const locationParts = [district, province, region].filter(Boolean);
  parts.push(
    `Chào mừng bạn đến với ${name}${
      locationParts.length > 0 ? `, tọa lạc tại ${locationParts.join(', ')}` : ''
    }.`
  );

  const category = cleanNarrationText(village.category);
  const age = cleanNarrationText(village.heritage_age);
  if (category || age) {
    parts.push(
      `Đây là làng nghề ${
        category ? `thủ công truyền thống về ${category}` : 'truyền thống'
      }${age ? ` với bề dày lịch sử ${age}` : ''}.`
    );
  }

  const overview = cleanNarrationText(
    village.overview || village.short_description
  );
  if (overview) {
    parts.push(overview);
  }

  const meaning = cleanNarrationText(village.cultural_meaning);
  if (meaning) {
    parts.push(`Về giá trị văn hóa: ${meaning}`);
  }

  if (Array.isArray(village.craft_steps) && village.craft_steps.length > 0) {
    const sorted = [...village.craft_steps].sort(
      (a, b) => (a.step_order ?? 0) - (b.step_order ?? 0)
    );
    const stepLabels = sorted
      .map((s) => cleanNarrationText(s.title || s.short_label))
      .filter(Boolean);
    if (stepLabels.length > 0) {
      parts.push(
        `Quy trình chế tác gồm ${stepLabels.length} công đoạn tiêu biểu: ${stepLabels.join(', ')}.`
      );
    }
  }

  if (Array.isArray(village.artisans) && village.artisans.length > 0) {
    const featured = village.artisans
      .slice(0, 2)
      .map((a) => {
        const title = cleanNarrationText(a.honorific_title);
        const artisanName = cleanNarrationText(a.attribution_name);
        if (!artisanName) return '';
        return `${title ? `${title} ` : ''}${artisanName}${
          a.years_of_craft ? ` với ${a.years_of_craft} năm gắn bó` : ''
        }`;
      })
      .filter(Boolean);
    if (featured.length > 0) {
      parts.push(
        `Nghệ nhân tiêu biểu giữ lửa cho làng nghề gồm: ${featured.join('; ')}.`
      );
    }
  }

  parts.push(
    'Mời bạn tiếp tục khám phá từng công đoạn chế tác và thử sức với bài trắc nghiệm di sản.'
  );

  return parts.join(' ').replace(/\s{2,}/g, ' ').trim();
}

export function splitTextForTts(text: string, maxLen = 180): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      if ((current ? `${current} ${sentence}` : sentence).length <= maxLen) {
        current = current ? `${current} ${sentence}` : sentence;
      } else {
        if (current) chunks.push(current);
        current = sentence;
      }
      continue;
    }

    // Split long sentences by words
    const words = sentence.split(/\s+/);
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length <= maxLen) {
        current = next;
      } else {
        if (current) chunks.push(current);
        current = word;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeWithGoogleTts(text: string): Promise<Buffer> {
  const chunks = splitTextForTts(text, 180);
  const buffers: Buffer[] = [];

  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
      chunk
    )}&tl=vi&client=tw-ob`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    if (!res.ok) {
      throw new Error(`Google TTS HTTP ${res.status}`);
    }
    const arr = await res.arrayBuffer();
    buffers.push(Buffer.from(arr));
  }

  return Buffer.concat(buffers);
}

async function synthesizeWithEdgeTts(text: string): Promise<Buffer> {
  const tts = new MsEdgeTTS({ synthesisTimeoutMs: 15000 });
  await tts.setMetadata(
    'vi-VN-HoaiMyNeural',
    OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
  );

  const { audioStream } = tts.toStream(text);

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    audioStream.on('data', (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    audioStream.on('end', () => {
      try {
        tts.close();
      } catch {
        // Ignore close errors
      }
      resolve(Buffer.concat(chunks));
    });
    audioStream.on('error', (err: Error) => {
      try {
        tts.close();
      } catch {
        // Ignore close errors
      }
      reject(err);
    });
  });
}

export async function synthesizeVietnameseSpeech(text: string): Promise<Buffer> {
  try {
    return await synthesizeWithGoogleTts(text);
  } catch {
    return await synthesizeWithEdgeTts(text);
  }
}

export const narrationService = {
  clearCache() {
    narrationCache.clear();
  },

  async getVillageNarration(
    slug: string
  ): Promise<{ buffer: Buffer; cacheHit: boolean } | null> {
    const cached = narrationCache.get(slug);
    if (cached) {
      return { buffer: cached, cacheHit: true };
    }

    const village = await villagesService.getPublicBySlug(slug);
    if (!village) {
      return null;
    }

    const script = buildVillageNarrationScript(village);
    const buffer = await synthesizeVietnameseSpeech(script);

    if (narrationCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = narrationCache.keys().next().value;
      if (oldestKey) narrationCache.delete(oldestKey);
    }
    narrationCache.set(slug, buffer);

    return { buffer, cacheHit: false };
  },
};
