import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Region } from '@prisma/client';
import { SendChatMessageDto } from '../dto/send-chat-message.dto';
import { AiTripPlannerRepository } from '../repositories/ai-trip-planner.repository';

export interface ItinerarySlot {
  period: 'morning' | 'noon' | 'afternoon';
  label: string;
  timeRange: string;
  activity: string;
  villageSlug?: string;
}

export interface ChatVillageRef {
  id: string;
  slug: string;
  name: string;
  province: string;
  region: Region;
  address: string;
  openingHours: string | null;
  visitDurationMinutes: number | null;
  estimatedCost: string | number | null;
}

export interface AiChatResponse {
  reply: string;
  mode: 'gemini' | 'mock';
  matched: boolean;
  itinerary: ItinerarySlot[];
  villages: ChatVillageRef[];
  suggestedVillages: ChatVillageRef[];
  preferences: {
    region: Region | null;
    durationLabel: string;
    budgetText: string | null;
  };
}

type DbVillage = Awaited<
  ReturnType<AiTripPlannerRepository['findActiveVillagesForChat']>
>[number];

const REGION_LABEL: Record<Region, string> = {
  NORTH: 'Miền Bắc',
  CENTRAL: 'Miền Trung',
  SOUTH: 'Miền Nam',
};

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toVillageRef(v: DbVillage): ChatVillageRef {
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    province: v.province,
    region: v.region,
    address: v.address,
    openingHours: v.openingHours ?? null,
    visitDurationMinutes: v.visitDurationMinutes ?? null,
    estimatedCost:
      v.estimatedCost !== null && v.estimatedCost !== undefined
        ? Number(v.estimatedCost)
        : null,
  };
}

function detectRegion(normalizedPrompt: string): Region | null {
  if (
    normalizedPrompt.includes('mien bac') ||
    normalizedPrompt.includes('ha noi') ||
    normalizedPrompt.includes('bac')
  ) {
    return Region.NORTH;
  }
  if (
    normalizedPrompt.includes('mien trung') ||
    normalizedPrompt.includes('hoi an') ||
    normalizedPrompt.includes('quang nam') ||
    normalizedPrompt.includes('da nang') ||
    normalizedPrompt.includes('hue')
  ) {
    return Region.CENTRAL;
  }
  if (
    normalizedPrompt.includes('mien nam') ||
    normalizedPrompt.includes('dong thap') ||
    normalizedPrompt.includes('can tho') ||
    normalizedPrompt.includes('sai gon')
  ) {
    return Region.SOUTH;
  }
  return null;
}

function detectDuration(normalizedPrompt: string): string {
  if (normalizedPrompt.includes('nua ngay')) return 'Nửa ngày';
  if (
    normalizedPrompt.includes('cuoi tuan') ||
    normalizedPrompt.includes('2 ngay')
  ) {
    return '2 ngày / cuối tuần';
  }
  return '1 ngày';
}

function detectBudget(prompt: string): string | null {
  const match = prompt.match(
    /(?:^|[\s,(])(\d+(?:[.,]\d+)?\s*(?:k|nghin|ngàn|ngan|trieu|triệu|vnđ|vnd|đ)(?=$|[\s,.;:!?)]))/i,
  );
  return match ? match[1].trim() : null;
}

function formatCost(cost: string | number | null): string {
  if (cost === null || cost === undefined) return 'Đang cập nhật';
  const num = Number(cost);
  if (!Number.isFinite(num)) return String(cost);
  return `~${num.toLocaleString('vi-VN')}đ / người (tham khảo)`;
}

function buildMockItinerary(
  matchedVillages: DbVillage[],
  durationLabel: string,
  budgetText: string | null,
): { reply: string; itinerary: ItinerarySlot[] } {
  const primary = matchedVillages[0];
  const secondary = matchedVillages[1];
  const primaryExp = primary.experiences[0]?.title;
  const secondaryExp = secondary?.experiences[0]?.title;

  const itinerary: ItinerarySlot[] = [
    {
      period: 'morning',
      label: 'Buổi sáng',
      timeRange: '08:30 – 11:30',
      activity: `Di chuyển tới ${primary.name} (${primary.address}). Giờ mở cửa: ${primary.openingHours || 'Đang cập nhật'}. ${primaryExp ? `Trải nghiệm nổi bật: ${primaryExp}.` : 'Tham quan không gian nghề truyền thống và trò chuyện cùng nghệ nhân.'}`,
      villageSlug: primary.slug,
    },
    {
      period: 'noon',
      label: 'Buổi trưa',
      timeRange: '11:30 – 13:30',
      activity: `Nghỉ trưa và thưởng thức ẩm thực địa phương khu vực ${primary.province}.${budgetText ? ` Gợi ý phân bổ chi phí hợp lý theo ngân sách tham khảo ${budgetText}.` : ' Chi phí ăn uống mang tính tham khảo tùy lựa chọn cá nhân.'}`,
    },
    {
      period: 'afternoon',
      label: 'Buổi chiều',
      timeRange: '13:30 – 16:30',
      activity: secondary
        ? `Tiếp tục ghé thăm ${secondary.name} (${secondary.address}). ${secondaryExp ? `Hoạt động gợi ý: ${secondaryExp}.` : 'Khám phá quy trình chế tác và chụp ảnh lưu niệm.'} Chi phí tham khảo tại ${primary.name}: ${formatCost(primary.estimatedCost !== null ? Number(primary.estimatedCost) : null)}.`
        : `Tiếp tục khám phá ${primary.name}, xem công đoạn hoàn thiện sản phẩm và chụp ảnh lưu niệm. Thời lượng gợi ý: ${primary.visitDurationMinutes ? `${primary.visitDurationMinutes} phút` : 'Đang cập nhật'}. Chi phí tham khảo: ${formatCost(primary.estimatedCost !== null ? Number(primary.estimatedCost) : null)}.`,
      villageSlug: (secondary ?? primary).slug,
    },
  ];

  const names = matchedVillages.map((v) => v.name).join(' và ');
  const reply = `Mình gợi ý lịch trình ${durationLabel.toLowerCase()} dựa trên dữ liệu thực tế của ${names}${budgetText ? ` (ngân sách tham khảo: ${budgetText})` : ''}. Chi phí và giờ mở cửa chỉ mang tính tham khảo để bạn chủ động sắp xếp chuyến đi.`;

  return { reply, itinerary };
}

@Injectable()
export class AiTripPlannerService {
  private readonly logger = new Logger(AiTripPlannerService.name);

  constructor(
    private readonly aiTripPlannerRepository: AiTripPlannerRepository,
    private readonly configService: ConfigService,
  ) {}

  findMySessions(userId: string) {
    return this.aiTripPlannerRepository.findSessionsByUser(userId);
  }

  async chat(dto: SendChatMessageDto): Promise<AiChatResponse> {
    const prompt = dto.content.trim();
    const normalizedPrompt = normalizeVi(prompt);
    const region = detectRegion(normalizedPrompt);
    const durationLabel = detectDuration(normalizedPrompt);
    const budgetText = detectBudget(prompt);

    const activeVillages =
      await this.aiTripPlannerRepository.findActiveVillagesForChat();

    if (activeVillages.length === 0) {
      return {
        reply:
          'Hiện hệ thống chưa có dữ liệu làng nghề nào đang hoạt động để lập lịch trình. Bạn vui lòng quay lại sau nhé.',
        mode: 'mock',
        matched: false,
        itinerary: [],
        villages: [],
        suggestedVillages: [],
        preferences: { region, durationLabel, budgetText },
      };
    }

    let matchedVillages: DbVillage[] = activeVillages.filter((v) => {
      const normName = normalizeVi(v.name);
      const shortName = normName.replace(/^lang\s+/, '');
      const normSlug = v.slug.replace(/-/g, ' ');
      return (
        normalizedPrompt.includes(normName) ||
        (shortName.length >= 4 && normalizedPrompt.includes(shortName)) ||
        normalizedPrompt.includes(normSlug)
      );
    });

    if (matchedVillages.length === 0 && region) {
      matchedVillages = activeVillages
        .filter((v) => v.region === region)
        .slice(0, 2);
    }

    const askingUnknownVillage =
      matchedVillages.length === 0 &&
      (normalizedPrompt.includes('lang ') ||
        normalizedPrompt.includes('gom ') ||
        normalizedPrompt.includes('lua ') ||
        normalizedPrompt.includes('moc '));

    if (
      matchedVillages.length === 0 &&
      !askingUnknownVillage &&
      dto.villageId
    ) {
      const byId = activeVillages.find((v) => v.id === dto.villageId);
      if (byId) matchedVillages = [byId];
    }

    if (matchedVillages.length === 0 && askingUnknownVillage) {
      const suggestions = activeVillages.slice(0, 4).map(toVillageRef);
      return {
        reply: `Mình chưa có dữ liệu về làng nghề bạn nhắc tới trong hệ thống. Bạn có thể chọn một trong các làng nghề đang có sẵn bên dưới để mình lập lịch trình chính xác nhé!`,
        mode: 'mock',
        matched: false,
        itinerary: [],
        villages: [],
        suggestedVillages: suggestions,
        preferences: { region, durationLabel, budgetText },
      };
    }

    if (matchedVillages.length === 0) {
      matchedVillages = activeVillages.slice(0, 2);
    } else {
      matchedVillages = matchedVillages.slice(0, 2);
    }

    const mockResult = buildMockItinerary(
      matchedVillages,
      durationLabel,
      budgetText,
    );

    const apiKey = this.configService.get<string>('ai.geminiApiKey') || '';
    let reply = mockResult.reply;
    let itinerary = mockResult.itinerary;
    let mode: 'gemini' | 'mock' = 'mock';

    if (apiKey) {
      const geminiResult = await this.tryGenerateWithGemini(
        apiKey,
        prompt,
        matchedVillages,
        durationLabel,
        budgetText,
        dto.history ?? [],
      );
      if (geminiResult) {
        reply = geminiResult.reply;
        if (geminiResult.itinerary.length > 0) {
          itinerary = geminiResult.itinerary;
        }
        mode = 'gemini';
      }
    }

    return {
      reply,
      mode,
      matched: true,
      itinerary,
      villages: matchedVillages.map(toVillageRef),
      suggestedVillages: [],
      preferences: { region, durationLabel, budgetText },
    };
  }

  private async tryGenerateWithGemini(
    apiKey: string,
    userPrompt: string,
    villages: DbVillage[],
    durationLabel: string,
    budgetText: string | null,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
  ): Promise<{ reply: string; itinerary: ItinerarySlot[] } | null> {
    const model =
      this.configService.get<string>('ai.geminiModel') ||
      'gemini-flash-lite-latest';
    const timeoutMs = this.configService.get<number>('ai.timeoutMs') || 15000;

    const validSlugs = new Set(villages.map((v) => v.slug));
    const contextLines = villages.map((v) => ({
      name: v.name,
      slug: v.slug,
      address: v.address,
      province: v.province,
      region: REGION_LABEL[v.region],
      openingHours: v.openingHours || 'Đang cập nhật',
      visitDurationMinutes: v.visitDurationMinutes || 'Đang cập nhật',
      estimatedCost:
        v.estimatedCost !== null ? Number(v.estimatedCost) : 'Đang cập nhật',
      experiences: v.experiences.map((e) => e.title),
    }));

    const historyText =
      history.length > 0
        ? history
            .slice(-4)
            .map(
              (h) =>
                `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`,
            )
            .join('\n')
        : 'Chưa có.';

    const instruction = [
      'Bạn là trợ lý lên lịch trình và chỉnh sửa lịch trình làng nghề Apex Culture (KHÔNG phải chatbot tán gẫu chung, 100% phi thương mại, không gợi ý đặt vé/thanh toán).',
      'Chỉ sử dụng đúng dữ liệu làng nghề sau, tuyệt đối không bịa giờ mở cửa, địa chỉ hay chi phí:',
      JSON.stringify(contextLines),
      `Lịch sử hội thoại gần nhất:\n${historyText}`,
      `Thời lượng: ${durationLabel}. Ngân sách tham khảo: ${budgetText || 'không nêu'}.`,
      `Yêu cầu hiện tại của người dùng: ${userPrompt}`,
      'Nếu người dùng yêu cầu đổi khung giờ / thêm nghỉ trưa / dời giờ đi (vd: 14:00 - 22:00), hãy CẬP NHẬT TRỰC TIẾP vào mảng itinerary và nhắc nhẹ nếu giờ đó ngoài giờ mở cửa của làng nghề trong DB.',
      'Trả về DUY NHẤT JSON hợp lệ theo schema:',
      '{"reply":"string ngắn gọn 2-4 câu tiếng Việt","itinerary":[{"period":"morning|noon|afternoon","label":"string","timeRange":"HH:MM – HH:MM","activity":"string","villageSlug":"slug hoặc bỏ trống"}]}',
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            generationConfig: { responseMimeType: 'application/json' },
            contents: [{ role: 'user', parts: [{ text: instruction }] }],
          }),
        });

        if (response.status === 503 && attempt === 0) {
          this.logger.warn('Gemini API returned HTTP 503, retrying once...');
          continue;
        }
        if (!response.ok) {
          this.logger.warn(`Gemini API returned HTTP ${response.status}`);
          return null;
        }

        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (!rawText) return null;

        const parsed = JSON.parse(rawText) as {
          reply?: string;
          itinerary?: Array<{
            period?: string;
            label?: string;
            timeRange?: string;
            activity?: string;
            villageSlug?: string;
          }>;
        };
        if (!parsed.reply || typeof parsed.reply !== 'string') return null;

        const slots: ItinerarySlot[] = Array.isArray(parsed.itinerary)
          ? parsed.itinerary
              .filter((s) => s && s.label && s.timeRange && s.activity)
              .map((s) => ({
                period:
                  s.period === 'morning' ||
                  s.period === 'noon' ||
                  s.period === 'afternoon'
                    ? s.period
                    : 'afternoon',
                label: String(s.label),
                timeRange: String(s.timeRange),
                activity: String(s.activity),
                ...(s.villageSlug && validSlugs.has(s.villageSlug)
                  ? { villageSlug: s.villageSlug }
                  : {}),
              }))
          : [];

        return { reply: parsed.reply.trim(), itinerary: slots };
      } catch (err) {
        this.logger.warn(
          `Gemini API fallback to mock: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    return null;
  }
}
