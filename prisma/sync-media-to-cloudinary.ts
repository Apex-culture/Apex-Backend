import { PrismaClient } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';

const prisma = new PrismaClient();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
const cloudFolder = process.env.CLOUDINARY_FOLDER?.trim() || 'apex-culture';

if (!cloudName || !apiKey || !apiSecret) {
  throw new Error('Missing CLOUDINARY_* environment variables in .env');
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function uploadBuffer(
  buffer: Buffer,
  folder: string,
  publicId: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        overwrite: true,
        resource_type: 'image',
      },
      (err, result) => {
        if (err || !result) {
          reject(err ?? new Error('Empty Cloudinary response'));
          return;
        }
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

async function resolveWikimediaDirectUrl(
  wikiUrl: string,
): Promise<string | null> {
  const marker = '/wiki/';
  const idx = wikiUrl.indexOf(marker);
  if (idx === -1) return null;
  const title = decodeURIComponent(wikiUrl.slice(idx + marker.length));
  if (!title.startsWith('File:')) return null;

  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url&iiurlwidth=1280&format=json`;
  const res = await fetch(apiUrl, {
    headers: {
      'User-Agent':
        'ApexCultureHeritageApp/1.0 (https://github.com/Apex-culture)',
    },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { imageinfo?: Array<{ thumburl?: string; url?: string }> }
      >;
    };
  };
  const first = Object.values(data.query?.pages ?? {})[0];
  return first?.imageinfo?.[0]?.thumburl ?? first?.imageinfo?.[0]?.url ?? null;
}

async function fetchBuffer(url: string): Promise<Buffer | null> {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'ApexCultureHeritageApp/1.0 (https://github.com/Apex-culture)',
    },
  });
  if (!res.ok) return null;
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

interface MediaRow {
  id: string;
  village_id: string;
  village_slug: string;
  media_type: 'IMAGE' | 'VIDEO';
  category: string;
  url: string;
  thumbnail_url: string | null;
}

async function main() {
  // 1. Sync remaining IMAGE rows to Cloudinary
  const pendingImages = await prisma.$queryRaw<MediaRow[]>`
    SELECT m.id, m.village_id, v.slug AS village_slug, m.media_type, m.category, m.url, m.thumbnail_url
    FROM village_media m
    JOIN craft_villages v ON v.id = m.village_id
    WHERE m.media_type = 'IMAGE'
      AND m.url NOT LIKE '%res.cloudinary.com%'
    ORDER BY v.slug, m.sort_order
  `;
  console.log(`Found ${pendingImages.length} IMAGE rows not yet on Cloudinary.`);

  let imgUploaded = 0;
  let imgFailed = 0;
  for (const row of pendingImages) {
    try {
      const directUrl = row.url.includes('commons.wikimedia.org/wiki/')
        ? await resolveWikimediaDirectUrl(row.url)
        : row.url;

      if (!directUrl) {
        console.warn(`  [SKIP] No direct URL for ${row.village_slug}: ${row.url}`);
        imgFailed++;
        continue;
      }

      const buf = await fetchBuffer(directUrl);
      if (!buf || buf.length < 1000) {
        console.warn(`  [SKIP] Empty/blocked download for ${row.village_slug}`);
        imgFailed++;
        await sleep(600);
        continue;
      }

      const secureUrl = await uploadBuffer(
        buf,
        `${cloudFolder}/villages/${row.village_slug}`,
        `img_${row.id.slice(0, 8)}`,
      );

      await prisma.$executeRaw`
        UPDATE "village_media"
        SET "url" = ${secureUrl},
            "thumbnail_url" = ${secureUrl},
            "updated_at" = NOW()
        WHERE "id" = ${row.id}::uuid
      `;

      if (row.category === 'cover') {
        await prisma.$executeRaw`
          UPDATE "craft_villages"
          SET "thumbnail_url" = ${secureUrl},
              "cover_image_url" = ${secureUrl}
          WHERE "id" = ${row.village_id}::uuid
        `;
      }

      imgUploaded++;
      console.log(`  [IMG OK ${imgUploaded}/${pendingImages.length}] ${row.village_slug} (${row.category})`);
    } catch (err) {
      imgFailed++;
      console.warn(
        `  [IMG ERR] ${row.village_slug}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    await sleep(700);
  }

  // 2. Sync all 58 VIDEO thumbnails to Cloudinary
  const pendingVideos = await prisma.$queryRaw<MediaRow[]>`
    SELECT m.id, m.village_id, v.slug AS village_slug, m.media_type, m.category, m.url, m.thumbnail_url
    FROM village_media m
    JOIN craft_villages v ON v.id = m.village_id
    WHERE m.media_type = 'VIDEO'
      AND (m.thumbnail_url IS NULL OR m.thumbnail_url NOT LIKE '%res.cloudinary.com%')
    ORDER BY v.slug, m.sort_order
  `;
  console.log(`Found ${pendingVideos.length} VIDEO thumbnails not yet on Cloudinary.`);

  let thumbUploaded = 0;
  let thumbFailed = 0;
  for (const row of pendingVideos) {
    try {
      const thumbSrc = row.thumbnail_url;
      if (!thumbSrc) {
        thumbFailed++;
        continue;
      }
      const buf = await fetchBuffer(thumbSrc);
      if (!buf || buf.length < 500) {
        thumbFailed++;
        continue;
      }
      const secureUrl = await uploadBuffer(
        buf,
        `${cloudFolder}/videos/${row.village_slug}`,
        `thumb_${row.id.slice(0, 8)}`,
      );
      await prisma.$executeRaw`
        UPDATE "village_media"
        SET "thumbnail_url" = ${secureUrl},
            "updated_at" = NOW()
        WHERE "id" = ${row.id}::uuid
      `;
      thumbUploaded++;
      if (thumbUploaded % 10 === 0 || thumbUploaded === pendingVideos.length) {
        console.log(`  [THUMB OK ${thumbUploaded}/${pendingVideos.length}]`);
      }
    } catch (err) {
      thumbFailed++;
      console.warn(
        `  [THUMB ERR] ${row.village_slug}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  console.log(
    `Done! Images uploaded: ${imgUploaded} (failed/skipped: ${imgFailed}) | Video thumbs uploaded: ${thumbUploaded} (failed: ${thumbFailed})`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
