import {
  MediaType,
  PostStatus,
  PrismaClient,
  Region,
  UserRole,
  VerificationStatus,
  VillageStatus,
} from '@prisma/client';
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
    {
      name: 'Đá mỹ nghệ',
      slug: 'da-my-nghe',
      description: 'Nghề điêu khắc đá mỹ nghệ truyền thống',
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
      thumbnailUrl:
        'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=80',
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
      thumbnailUrl:
        'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1200&q=80',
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
      thumbnailUrl:
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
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
      thumbnailUrl:
        'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=1200&q=80',
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['gom-su'],
      name: 'Làng gốm Thanh Hà',
      slug: 'lang-gom-thanh-ha',
      shortDescription:
        'Làng gốm đất nung hơn 500 năm bên bờ sông Thu Bồn, Hội An.',
      description:
        'Làng gốm Thanh Hà nổi tiếng với kỹ thuật chuốt gốm bàn xoay thủ công bằng chân và nung củi truyền thống.',
      history:
        'Hình thành từ thế kỷ XVI khi các bậc tiền hiền vùng Thanh Hóa, Nghệ An di cư vào lập ấp bên sông Thu Bồn.',
      address: 'Phường Thanh Hà, Thành phố Hội An',
      province: 'Quảng Nam',
      region: Region.CENTRAL,
      latitude: 15.8775,
      longitude: 108.3056,
      openingHours: '08:00 - 17:30',
      estimatedCost: 70000,
      visitDurationMinutes: 120,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80',
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['da-my-nghe'],
      name: 'Làng đá mỹ nghệ Non Nước',
      slug: 'lang-da-non-nuoc',
      shortDescription:
        'Làng nghề điêu khắc đá cẩm thạch hơn 300 năm dưới chân Ngũ Hành Sơn.',
      description:
        'Nghề điêu khắc đá Non Nước kết tinh nghệ thuật chạm trổ tinh xảo của các nghệ nhân miền Trung.',
      history:
        'Khởi nguồn từ cuối thế kỷ XVII dưới chân dãy Ngũ Hành Sơn và được công nhận Di sản văn hóa phi vật thể quốc gia.',
      address: 'Phường Hòa Hải, Quận Ngũ Hành Sơn',
      province: 'Đà Nẵng',
      region: Region.CENTRAL,
      latitude: 16.0031,
      longitude: 108.2634,
      openingHours: '08:00 - 18:00',
      estimatedCost: 90000,
      visitDurationMinutes: 120,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80',
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['dan-lat'],
      name: 'Làng chiếu Cẩm Nê',
      slug: 'lang-chieu-cam-ne',
      shortDescription:
        'Làng nghề dệt chiếu hoa truyền thống bên sông Cầu Đỏ, Đà Nẵng.',
      description:
        'Chiếu Cẩm Nê nổi tiếng với sợi cói mảnh, bền chắc và hoa văn chữ Thọ, chữ Hỷ dệt thủ công.',
      history:
        'Tồn tại từ thế kỷ XV bên bờ sông Cầu Đỏ, từng được triều đình nhà Nguyễn ban sắc phong.',
      address: 'Xã Hòa Tiến, Huyện Hòa Vang',
      province: 'Đà Nẵng',
      region: Region.CENTRAL,
      latitude: 15.984,
      longitude: 108.191,
      openingHours: '07:30 - 17:00',
      estimatedCost: 60000,
      visitDurationMinutes: 90,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=1200&q=80',
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
    {
      craftTypeId: craftTypes['tranh-dan-gian'],
      name: 'Làng tranh dân gian Đông Hồ',
      slug: 'lang-tranh-dong-ho',
      shortDescription:
        'Cái nôi của tranh khắc gỗ dân gian trên giấy điệp Kinh Bắc.',
      description:
        'Tranh Đông Hồ sử dụng màu sắc hoàn toàn từ tự nhiên như vỏ sò điệp, hoa hòe, lá chàm và than tre.',
      history:
        'Hình thành từ thế kỷ XVI bên bờ sông Đuống, phản ánh ước vọng bình dị và triết lý sống của người Việt.',
      address: 'Phường Song Hồ, Thị xã Thuận Thành',
      province: 'Bắc Ninh',
      region: Region.NORTH,
      latitude: 21.0734,
      longitude: 106.0912,
      openingHours: '08:00 - 17:30',
      estimatedCost: 100000,
      visitDurationMinutes: 120,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1000&q=80',
      coverImageUrl:
        'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1200&q=80',
      isVerified: true,
      status: VillageStatus.ACTIVE,
    },
  ];

  for (const village of villagesData) {
    const createdVillage = await prisma.craftVillage.upsert({
      where: { slug: village.slug },
      update: {
        name: village.name,
        status: village.status,
        thumbnailUrl: village.thumbnailUrl,
        coverImageUrl: village.coverImageUrl,
      },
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
        role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: 'APPROVED',
      artisanVerifiedAt: new Date(),
        bio: 'Hơn 40 năm giữ lửa lò bầu gốm đất nung Thanh Hà bên sông Thu Bồn.',
        avatarUrl:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
        isActive: true,
      },
      create: {
        email: artisanEmail,
        passwordHash: artisanPasswordHash,
        fullName: artisanName,
        role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: 'APPROVED',
      artisanVerifiedAt: new Date(),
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

  // 5. Seed Community Demo Accounts & Sample Published Posts (Real UUIDs for Feed, Like, Bookmark & Comments)
  const demoPasswordHash = await bcrypt.hash('Demo@123456', 10);
  const gomCraftTypeForDemo = craftTypes['gom-su'];
  const thanhHaVillage = await prisma.craftVillage.findUnique({
    where: { slug: 'lang-gom-thanh-ha' },
  });
  const vanPhucVillage = await prisma.craftVillage.findUnique({
    where: { slug: 'lang-lua-van-phuc' },
  });
  const kimBongVillage = await prisma.craftVillage.findUnique({
    where: { slug: 'lang-moc-kim-bong' },
  });

  const demoArtisan = await prisma.user.upsert({
    where: { email: 'nghenhan.bay@apex.local' },
    update: {
      fullName: 'Trần Văn Bảy',
      role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: 'APPROVED',
      artisanVerifiedAt: new Date(),
      isActive: true,
    },
    create: {
      email: 'nghenhan.bay@apex.local',
      passwordHash: demoPasswordHash,
      fullName: 'Trần Văn Bảy',
      role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: 'APPROVED',
      artisanVerifiedAt: new Date(),
      bio: 'Hơn 40 năm giữ lửa lò bầu gốm đất nung Thanh Hà bên sông Thu Bồn.',
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
      isActive: true,
    },
  });

  await prisma.artisanProfile.upsert({
    where: { userId: demoArtisan.id },
    update: {
      craftTypeId: gomCraftTypeForDemo ?? null,
      craftVillageId: thanhHaVillage?.id ?? null,
      craftName: 'Gốm đất nung Thanh Hà',
      yearsOfExperience: 40,
      verificationStatus: VerificationStatus.APPROVED,
    },
    create: {
      userId: demoArtisan.id,
      craftTypeId: gomCraftTypeForDemo ?? null,
      craftVillageId: thanhHaVillage?.id ?? null,
      craftName: 'Gốm đất nung Thanh Hà',
      yearsOfExperience: 40,
      verificationStatus: VerificationStatus.APPROVED,
    },
  });

  const demoMember = await prisma.user.upsert({
    where: { email: 'minhanh@apex.local' },
    update: {
      fullName: 'Nguyễn Minh Anh',
      role: UserRole.MEMBER,
      isActive: true,
    },
    create: {
      email: 'minhanh@apex.local',
      passwordHash: demoPasswordHash,
      fullName: 'Nguyễn Minh Anh',
      role: UserRole.MEMBER,
      bio: 'Yêu thích du lịch văn hóa và khám phá làng nghề truyền thống Việt Nam.',
      avatarUrl:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
      isActive: true,
    },
  });

  const existingPostsCount = await prisma.post.count({
    where: { deletedAt: null },
  });

  if (existingPostsCount === 0) {
    const samplePosts = [
      {
        id: '11111111-1111-4111-8111-111111111101',
        authorId: demoArtisan.id,
        villageId: thanhHaVillage?.id ?? null,
        title: 'Một buổi sáng chuốt gốm bên bờ sông Thu Bồn',
        content:
          'Từ 8h sáng các lò gốm tại khối Nam Diêu đã đỏ lửa. Du khách đến trải nghiệm nên mặc trang phục thoải mái để tự tay chuốt đất sét bên bàn xoay và nghe nghệ nhân kể chuyện 500 năm giữ lửa.',
        isVerified: true,
        publishedAt: new Date('2026-12-25T07:00:00.000Z'),
        imageUrl:
          'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=900&q=80',
        initialComment: {
          authorId: demoMember.id,
          content:
            'Cho mình hỏi cuối tuần làng gốm có nhận nhóm khách đi lẻ trải nghiệm chuốt gốm không ạ?',
        },
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        authorId: demoMember.id,
        villageId: vanPhucVillage?.id ?? null,
        title: 'Kinh nghiệm đi dệt lụa cuối tuần tại Hà Đông',
        content:
          'Chỉ mất hơn 30 phút từ trung tâm Hà Nội, bạn có thể dạo quanh phố lụa Vạn Phúc, xem khung cửi cổ hoạt động và tìm hiểu cách nhuộm lụa tự nhiên truyền thống.',
        isVerified: true,
        publishedAt: new Date('2026-12-24T10:30:00.000Z'),
        imageUrl:
          'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=900&q=80',
        initialComment: {
          authorId: demoArtisan.id,
          content:
            'Cảm ơn bạn đã chia sẻ! Nên ghé xưởng dệt vào buổi sáng khoảng 8h30–10h30 để thấy rõ nhất quy trình lên khung cửi.',
        },
      },
      {
        id: '11111111-1111-4111-8111-111111111103',
        authorId: demoMember.id,
        villageId: kimBongVillage?.id ?? null,
        title: 'Khám phá nghề mộc Kim Bồng và kỹ thuật chạm khắc gỗ',
        content:
          'Những đường đục tinh xảo của người thợ mộc Kim Bồng mang dấu ấn hàng trăm năm bên dòng Thu Bồn. Buổi sáng là thời điểm lý tưởng để ghé thăm xưởng và trò chuyện cùng các nghệ nhân.',
        isVerified: false,
        publishedAt: new Date('2026-12-23T08:15:00.000Z'),
        imageUrl:
          'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=900&q=80',
        initialComment: null,
      },
    ];

    for (const item of samplePosts) {
      await prisma.post.create({
        data: {
          id: item.id,
          authorId: item.authorId,
          villageId: item.villageId,
          title: item.title,
          content: item.content,
          status: PostStatus.PUBLISHED,
          isVerified: item.isVerified,
          publishedAt: item.publishedAt,
          commentsCount: item.initialComment ? 1 : 0,
          media: {
            create: [
              {
                mediaType: MediaType.IMAGE,
                url: item.imageUrl,
                sortOrder: 0,
              },
            ],
          },
          ...(item.initialComment
            ? {
                comments: {
                  create: [
                    {
                      authorId: item.initialComment.authorId,
                      content: item.initialComment.content,
                    },
                  ],
                },
              }
            : {}),
        },
      });
    }
    console.log('Seeded 3 published community posts with sample comments.');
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
