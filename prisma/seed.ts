import { PrismaClient, Region, UserRole, VillageStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding APEX - Lang nghe Viet Nam database...');

  // 1. Seed Craft Types
  const craftTypesData = [
    {
      name: 'Gốm sứ',
      slug: 'gom-su',
      description: 'Nghề làm gốm và đồ sứ truyền thống Việt Nam',
    },
    {
      name: 'Dệt lụa',
      slug: 'det-lua',
      description: 'Nghề ươm tơ, dệt lụa và thổ cẩm truyền thống',
    },
    {
      name: 'Mộc mỹ nghệ',
      slug: 'moc-my-nghe',
      description: 'Nghề chạm khắc gỗ và mộc truyền thống',
    },
    {
      name: 'Tranh dân gian',
      slug: 'tranh-dan-gian',
      description: 'Nghề làm tranh khắc gỗ và tranh dân gian',
    },
    {
      name: 'Đan lát',
      slug: 'dan-lat',
      description: 'Nghề đan mây tre lá thủ công',
    },
  ];

  const craftTypes: Record<string, string> = {};
  for (const ct of craftTypesData) {
    const record = await prisma.craftType.upsert({
      where: { slug: ct.slug },
      update: { name: ct.name, description: ct.description },
      create: ct,
    });
    craftTypes[ct.slug] = record.id;
  }

  // 2. Seed Sample Craft Villages
  const villagesData = [
    {
      craftTypeId: craftTypes['gom-su'],
      name: 'Làng gốm Bát Tràng',
      slug: 'lang-gom-bat-trang',
      shortDescription: 'Làng gốm cổ truyền nổi tiếng bên bờ sông Hồng.',
      description:
        'Làng gốm Bát Tràng có lịch sử hàng trăm năm, nổi tiếng với các sản phẩm gốm gia dụng, gốm tâm linh và gốm nghệ thuật.',
      address: 'Xã Bát Tràng, Huyện Gia Lâm',
      province: 'Hà Nội',
      region: Region.NORTH,
      latitude: 20.9765,
      longitude: 105.9154,
      openingHours: '08:00 - 17:30',
      estimatedCost: 150000,
      visitDurationMinutes: 180,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['det-lua'],
      name: 'Làng lụa Vạn Phúc',
      slug: 'lang-lua-van-phuc',
      shortDescription: 'Cái nôi của nghề dệt lụa tơ tằm Hà Đông.',
      description:
        'Làng lụa Vạn Phúc nổi tiếng với các sản phẩm lụa tơ tằm mềm mại, hoa văn tinh xảo.',
      address: 'Phường Vạn Phúc, Quận Hà Đông',
      province: 'Hà Nội',
      region: Region.NORTH,
      latitude: 20.9776,
      longitude: 105.7745,
      openingHours: '08:00 - 18:00',
      estimatedCost: 100000,
      visitDurationMinutes: 120,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['moc-my-nghe'],
      name: 'Làng mộc Kim Bồng',
      slug: 'lang-moc-kim-bong',
      shortDescription: 'Làng nghề mộc truyền thống gắn liền với phố cổ Hội An.',
      description:
        'Làng mộc Kim Bồng nổi tiếng với nghề đóng tàu thuyền và chạm khắc gỗ kiến trúc.',
      address: 'Xã Cẩm Kim, Thành phố Hội An',
      province: 'Quảng Nam',
      region: Region.CENTRAL,
      latitude: 15.8703,
      longitude: 108.3168,
      openingHours: '08:00 - 17:00',
      estimatedCost: 120000,
      visitDurationMinutes: 150,
      status: VillageStatus.ACTIVE,
    },
  ];

  for (const village of villagesData) {
    const createdVillage = await prisma.craftVillage.upsert({
      where: { slug: village.slug },
      update: { name: village.name, status: village.status },
      create: village,
    });

    const existingExp = await prisma.villageExperience.findFirst({
      where: { villageId: createdVillage.id },
    });

    if (!existingExp) {
      await prisma.villageExperience.create({
        data: {
          villageId: createdVillage.id,
          title: `Trải nghiệm thực tế tại ${createdVillage.name}`,
          description: 'Tham quan xưởng thủ công và nghe nghệ nhân chia sẻ quy trình làm nghề.',
          durationMinutes: 60,
          estimatedCost: 80000,
          isActive: true,
        },
      });
    }
  }

  // 3. Optional Admin Account (only when provided via environment variables)
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME || 'Apex Admin';

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        fullName: adminName,
        role: UserRole.ADMIN,
        isActive: true,
      },
      create: {
        email: adminEmail,
        passwordHash,
        fullName: adminName,
        role: UserRole.ADMIN,
        isActive: true,
      },
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(
      'Skipped admin seed (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set).',
    );
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
