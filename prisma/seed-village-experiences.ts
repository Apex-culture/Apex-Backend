import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const villages = await prisma.craftVillage.findMany({
    where: { deletedAt: null },
    include: {
      experiences: {
        where: { isActive: true, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      },
      media: {
        where: { isActive: true },
        orderBy: [{ mediaType: 'asc' }, { sortOrder: 'asc' }],
      },
      craftType: { select: { name: true } },
    },
  });

  let updatedVillages = 0;
  let updatedSteps = 0;

  for (const v of villages) {
    if (!v.visitDurationMinutes || !v.estimatedCost) {
      await prisma.craftVillage.update({
        where: { id: v.id },
        data: {
          visitDurationMinutes: v.visitDurationMinutes ?? 150,
          estimatedCost: v.estimatedCost ?? 80000,
        },
      });
      updatedVillages += 1;
    }

    // Collect distinct image URLs for this village from village_media + cover/thumbnail
    const candidateUrls = Array.from(
      new Set(
        [
          ...v.media
            .filter((m) => m.mediaType === 'IMAGE' && m.url)
            .map((m) => m.url),
          ...v.media
            .filter((m) => m.mediaType === 'VIDEO' && m.thumbnailUrl)
            .map((m) => m.thumbnailUrl as string),
          v.coverImageUrl,
          v.thumbnailUrl,
        ].filter((u): u is string => Boolean(u)),
      ),
    );

    const pickUrl = (idx: number) =>
      candidateUrls[idx % Math.max(1, candidateUrls.length)] ||
      'https://res.cloudinary.com/czu1wgln/image/upload/v1/apex/villages/default-craft.jpg';

    if (v.experiences.length === 0) {
      const craft = v.craftType?.name || 'thủ công truyền thống';
      const steps = [
        {
          title: 'Chuẩn bị nguyên liệu bản địa',
          description: `Tìm hiểu nguồn nguyên liệu tự nhiên đặc trưng của nghề ${craft} tại ${v.name}, cách chọn lọc và xử lý thủ công trước khi chế tác.`,
          durationMinutes: 35,
          estimatedCost: 0,
          imageUrl: pickUrl(0),
        },
        {
          title: 'Tạo hình & kỹ thuật chế tác cốt lõi',
          description: `Quan sát nghệ nhân thao tác các công đoạn chính của nghề ${craft} và tự tay thử nghiệm dưới sự hướng dẫn trực tiếp.`,
          durationMinutes: 60,
          estimatedCost: 50000,
          imageUrl: pickUrl(1),
        },
        {
          title: 'Hoàn thiện & bảo tồn di sản',
          description: `Chiêm ngưỡng sản phẩm hoàn chỉnh, nghe nghệ nhân chia sẻ câu chuyện giữ nghề và ý nghĩa văn hóa của ${v.name} (${v.province}).`,
          durationMinutes: 45,
          estimatedCost: 30000,
          imageUrl: pickUrl(2),
        },
      ];

      for (const s of steps) {
        await prisma.villageExperience.create({
          data: {
            villageId: v.id,
            title: s.title,
            description: s.description,
            durationMinutes: s.durationMinutes,
            estimatedCost: s.estimatedCost,
            imageUrl: s.imageUrl,
            isActive: true,
          },
        });
        updatedSteps += 1;
      }
    } else if (candidateUrls.length > 1) {
      // Ensure existing steps use distinct images from village_media
      for (let i = 0; i < v.experiences.length; i++) {
        const exp = v.experiences[i];
        const nextUrl = pickUrl(i);
        if (exp.imageUrl !== nextUrl) {
          await prisma.villageExperience.update({
            where: { id: exp.id },
            data: { imageUrl: nextUrl },
          });
          updatedSteps += 1;
        }
      }
    }
  }

  console.log(
    `Updated ${updatedVillages} villages and synced ${updatedSteps} distinct experience steps across ${villages.length} villages.`,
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
