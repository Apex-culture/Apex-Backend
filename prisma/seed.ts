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
      history:
        'Hình thành từ thời nhà Lý (thế kỷ XIV–XV) khi các nghệ nhân gốm từ Bồ Bát (Ninh Bình) di cư ra Thăng Long lập làng ven sông Hồng.',
      address: 'Xã Bát Tràng, Huyện Gia Lâm',
      province: 'Hà Nội',
      region: Region.NORTH,
      latitude: 20.9765,
      longitude: 105.9154,
      openingHours: '08:00 - 17:30',
      estimatedCost: 150000,
      visitDurationMinutes: 180,
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['det-lua'],
      name: 'Làng lụa Vạn Phúc',
      slug: 'lang-lua-van-phuc',
      shortDescription: 'Cái nôi của nghề dệt lụa tơ tằm Hà Đông.',
      description:
        'Làng lụa Vạn Phúc nổi tiếng với các sản phẩm lụa tơ tằm mềm mại, hoa văn tinh xảo.',
      history:
        'Có bề dày hơn 1.000 năm tuổi, từng được chọn làm lụa tiến vua dưới triều Nguyễn và giới thiệu tại các hội chợ quốc tế Marseille, Paris.',
      address: 'Phường Vạn Phúc, Quận Hà Đông',
      province: 'Hà Nội',
      region: Region.NORTH,
      latitude: 20.9776,
      longitude: 105.7745,
      openingHours: '08:00 - 18:00',
      estimatedCost: 100000,
      visitDurationMinutes: 120,
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['moc-my-nghe'],
      name: 'Làng mộc Kim Bồng',
      slug: 'lang-moc-kim-bong',
      shortDescription: 'Làng nghề mộc truyền thống gắn liền với phố cổ Hội An.',
      description:
        'Làng mộc Kim Bồng nổi tiếng với nghề đóng tàu thuyền và chạm khắc gỗ kiến trúc.',
      history:
        'Hình thành từ thế kỷ XVI, các nghệ nhân Kim Bồng góp phần xây dựng nên kiến trúc gỗ đặc sắc của đô thị cổ Hội An và kinh thành Huế.',
      address: 'Xã Cẩm Kim, Thành phố Hội An',
      province: 'Quảng Nam',
      region: Region.CENTRAL,
      latitude: 15.8703,
      longitude: 108.3168,
      openingHours: '08:00 - 17:00',
      estimatedCost: 120000,
      visitDurationMinutes: 150,
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['dan-lat'],
      name: 'Làng chiếu Định Yên',
      slug: 'lang-chieu-dinh-yen',
      shortDescription: 'Làng nghề dệt chiếu truyền thống nổi tiếng vùng Đồng Tháp Mười.',
      description:
        'Làng chiếu Định Yên nổi tiếng với kỹ thuật nhuộm lát, dệt chiếu bông rực rỡ và nét văn hóa chợ chiếu đêm độc đáo.',
      history:
        'Tồn tại hơn 100 năm bên bờ sông Hậu, nghề dệt chiếu Định Yên đã được công nhận là Di sản văn hóa phi vật thể quốc gia.',
      address: 'Xã Định Yên, Huyện Lấp Vò',
      province: 'Đồng Tháp',
      region: Region.SOUTH,
      latitude: 10.3046,
      longitude: 105.6277,
      openingHours: '07:30 - 17:00',
      estimatedCost: 80000,
      visitDurationMinutes: 120,
      isVerified: true,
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

  // 4. Optional Verified Artisan Account (when provided via environment variables)
  const artisanEmail = process.env.SEED_ARTISAN_EMAIL;
  const artisanPassword = process.env.SEED_ARTISAN_PASSWORD;
  const artisanName = process.env.SEED_ARTISAN_NAME || 'Trần Văn Bảy';

  if (artisanEmail && artisanPassword) {
    const artisanPasswordHash = await bcrypt.hash(artisanPassword, 10);
    const gomCraftType = await prisma.craftType.findFirst({
      where: { slug: 'gom' },
    });

    const artisanUser = await prisma.user.upsert({
      where: { email: artisanEmail },
      update: {
        fullName: artisanName,
        role: UserRole.ARTISAN,
        bio: 'Hơn 40 năm giữ lửa lò bầu gốm đất nung Thanh Hà bên sông Thu Bồn.',
        avatarUrl:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
        isActive: true,
      },
      create: {
        email: artisanEmail,
        passwordHash: artisanPasswordHash,
        fullName: artisanName,
        role: UserRole.ARTISAN,
        bio: 'Hơn 40 năm giữ lửa lò bầu gốm đất nung Thanh Hà bên sông Thu Bồn.',
        avatarUrl:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
        isActive: true,
      },
    });

    await prisma.artisanProfile.upsert({
      where: { userId: artisanUser.id },
      update: {
        craftTypeId: gomCraftType?.id ?? null,
        craftName: 'Làm gốm',
        yearsOfExperience: 40,
        verificationStatus: 'APPROVED',
      },
      create: {
        userId: artisanUser.id,
        craftTypeId: gomCraftType?.id ?? null,
        craftName: 'Làm gốm',
        yearsOfExperience: 40,
        verificationStatus: 'APPROVED',
      },
    });
    console.log(`Seeded verified artisan account: ${artisanEmail}`);
  } else {
    console.log(
      'Skipped artisan seed (SEED_ARTISAN_EMAIL / SEED_ARTISAN_PASSWORD not set).',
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
