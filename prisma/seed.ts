import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Seeding Apex Heritage database...');

  // 1. Default Users (Admin CMS + Demo Explorer)
  const adminPasswordHash = await bcrypt.hash('Admin@123456', 10);
  const explorerPasswordHash = await bcrypt.hash('Explorer@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@apex-heritage.vn' },
    update: {},
    create: {
      id: 'user-admin-apex',
      name: 'Biên tập viên Di sản Apex',
      handle: '@apex_admin',
      email: 'admin@apex-heritage.vn',
      password_hash: adminPasswordHash,
      role: 'admin',
      avatar_initials: 'AD',
      points: 0,
    },
  });

  await prisma.user.upsert({
    where: { email: 'minh.anh@apex-heritage.vn' },
    update: {},
    create: {
      id: 'user-demo-explorer',
      name: 'Nguyễn Minh Anh',
      handle: '@minhanh_heritage',
      email: 'minh.anh@apex-heritage.vn',
      password_hash: explorerPasswordHash,
      role: 'explorer',
      avatar_initials: 'MA',
      points: 120,
      saved_village_ids: ['v-thanh-ha'],
      visited_village_ids: ['v-thanh-ha', 'v-non-nuoc'],
    },
  });

  // 2. Pilot Craft Villages (Đà Nẵng – Quảng Nam + Bắc – Nam)
  const villages = [
    {
      id: 'v-thanh-ha',
      slug: 'gom-thanh-ha',
      name: 'Làng gốm Thanh Hà',
      province: 'Quảng Nam',
      district: 'Hội An',
      region: 'Miền Trung',
      category: 'Gốm',
      heritage_age: '500+ năm',
      short_description:
        'Làng gốm đất nung mộc nổi tiếng bên sông Thu Bồn, không tráng men, sắc đỏ cam ấm áp tự nhiên.',
      overview:
        'Làng gốm Thanh Hà là một trong những làng nghề truyền thống lâu đời nhất miền Trung, hình thành từ thế kỷ XVI bên bờ sông Thu Bồn. Điểm đặc trưng của gốm Thanh Hà nằm ở chất đất sét phù sa mịn, kỹ thuật chuốt tay trên bàn xoay gỗ và phương pháp nung mộc trong lò bầu hoàn toàn không dùng men hóa học.',
      cultural_meaning:
        'Mỗi sản phẩm gốm Thanh Hà từ chiếc tò he đất nung đến bình gốm mộc đều kết tinh hơi thở của đất, nước sông Thu Bồn và ngọn lửa giữ nghề qua hơn năm thế kỷ.',
      hero_image:
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
      ],
      lat: 15.8775,
      lng: 108.3056,
      map_pos: { x: 64, y: 58 },
      pin_variant: 'jade',
      history_timeline: [
        {
          id: 'th-1',
          era: 'Thế kỷ XVI',
          title: 'Hình thành làng nghề',
          description:
            'Các bậc tiền hiền di cư vào lập ấp bên sông Thu Bồn, mang theo kỹ thuật làm gốm đất nung truyền thống.',
        },
        {
          id: 'th-2',
          era: 'Năm 2019 – Nay',
          title: 'Di sản văn hóa phi vật thể quốc gia',
          description:
            'Nghề gốm Thanh Hà được Bộ Văn hóa, Thể thao & Du lịch công nhận Di sản văn hóa phi vật thể quốc gia.',
        },
      ],
      sources: [
        {
          id: 'src-th-1',
          title: 'Hồ sơ Di sản văn hóa phi vật thể Quốc gia – Nghề gốm Thanh Hà',
          publisher: 'Bộ Văn hóa, Thể thao & Du lịch',
          year: 2019,
        },
      ],
      status: 'PUBLISHED' as const,
      featured: true,
    },
    {
      id: 'v-non-nuoc',
      slug: 'da-my-nghe-non-nuoc',
      name: 'Làng đá mỹ nghệ Non Nước',
      province: 'Đà Nẵng',
      district: 'Ngũ Hành Sơn',
      region: 'Miền Trung',
      category: 'Đá',
      heritage_age: '400+ năm',
      short_description:
        'Làng điêu khắc đá cẩm thạch trứ danh dưới chân danh thắng Ngũ Hành Sơn, tinh xảo từng đường đục tay.',
      overview:
        'Làng đá mỹ nghệ Non Nước ra đời vào khoảng cuối thế kỷ XVII do ông Huỳnh Bá Quát truyền nghề. Trải qua hơn 400 năm, nghệ nhân Non Nước nổi tiếng với khả năng đọc vân đá và chạm khắc tượng nghệ thuật tinh xảo.',
      cultural_meaning:
        'Nghệ thuật điêu khắc đá Non Nước thể hiện sự kiên nhẫn, tâm tĩnh và tài hoa của người thợ xứ Quảng - Đà Nẵng.',
      hero_image:
        'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=800&q=80',
      ],
      lat: 16.0029,
      lng: 108.2633,
      map_pos: { x: 63, y: 54 },
      pin_variant: 'gold',
      history_timeline: [
        {
          id: 'nn-1',
          era: 'Cuối thế kỷ XVII',
          title: 'Tổ nghề Huỳnh Bá Quát khai lập',
          description:
            'Khởi nguồn nghề chế tác đá mỹ nghệ dưới chân Ngũ Hành Sơn.',
        },
      ],
      sources: [
        {
          id: 'src-nn-1',
          title: 'Di sản văn hóa phi vật thể Quốc gia – Nghề điêu khắc đá mỹ nghệ Non Nước',
          publisher: 'Sở Văn hóa & Thể thao TP. Đà Nẵng',
          year: 2014,
        },
      ],
      status: 'PUBLISHED' as const,
      featured: true,
    },
    {
      id: 'v-kim-bong',
      slug: 'moc-kim-bong',
      name: 'Làng mộc Kim Bồng',
      province: 'Quảng Nam',
      district: 'Hội An',
      region: 'Miền Trung',
      category: 'Mộc',
      heritage_age: '500+ năm',
      short_description:
        'Cái nôi kiến trúc gỗ nhà rường phố cổ Hội An với kỹ thuật mộng gỗ không đinh và thước tầm cổ truyền.',
      overview:
        'Nằm ở xã Cẩm Kim bên kia sông Hoài, làng mộc Kim Bồng từng dựng nên nhiều công trình kiến trúc gỗ nổi tiếng của Hội An và Kinh thành Huế.',
      cultural_meaning:
        'Mỗi mối mộng âm dương và đường chạm lộng Kim Bồng là di sản sống của kiến trúc truyền thống Việt Nam.',
      hero_image:
        'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
      gallery: [],
      lat: 15.8698,
      lng: 108.3168,
      map_pos: { x: 65, y: 60 },
      pin_variant: 'jade',
      history_timeline: [
        {
          id: 'kb-1',
          era: 'Thế kỷ XVI',
          title: 'Hình thành bên bờ sông Hoài',
          description:
            'Nghề mộc kiến trúc, đóng ghe bầu và chạm khắc mỹ nghệ phát triển mạnh.',
        },
      ],
      sources: [
        {
          id: 'src-kb-1',
          title: 'Nghề mộc Kim Bồng – Di sản văn hóa phi vật thể Quốc gia',
          publisher: 'Trung tâm Quản lý Bảo tồn Di sản Văn hóa Hội An',
          year: 2016,
        },
      ],
      status: 'PUBLISHED' as const,
      featured: true,
    },
    {
      id: 'v-bat-trang',
      slug: 'gom-bat-trang',
      name: 'Làng gốm Bát Tràng',
      province: 'Hà Nội',
      district: 'Gia Lâm',
      region: 'Miền Bắc',
      category: 'Gốm',
      heritage_age: '700+ năm',
      short_description:
        'Làng gốm men lam, men rạn nức tiếng kinh kỳ ven sông Hồng với bề dày lịch sử hơn 7 thế kỷ.',
      overview:
        'Làng gốm Bát Tràng nổi tiếng với các dòng men cổ như men lam, men ngọc, men rạn và kỹ thuật vẽ tay tinh tế bằng bút lông.',
      cultural_meaning:
        'Bát Tràng đại diện cho tinh hoa gốm mỹ nghệ Bắc Bộ, gắn bó mật thiết với đời sống tín ngưỡng và văn hóa người Việt.',
      hero_image:
        'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1000&q=80',
      gallery: [],
      lat: 20.9772,
      lng: 105.9154,
      map_pos: { x: 46, y: 20 },
      pin_variant: 'gold',
      history_timeline: [],
      sources: [
        {
          id: 'src-bt-1',
          title: 'Nghề gốm cổ truyền Bát Tràng',
          publisher: 'Sở Văn hóa và Thể thao Hà Nội',
          year: 2019,
        },
      ],
      status: 'PUBLISHED' as const,
      featured: false,
    },
  ];

  for (const v of villages) {
    await prisma.village.upsert({
      where: { id: v.id },
      update: {},
      create: v,
    });
  }

  // 3. Craft Steps for Thanh Hà
  await prisma.craftStep.upsert({
    where: { id: 'cs-th-1' },
    update: {},
    create: {
      id: 'cs-th-1',
      village_id: 'v-thanh-ha',
      step_order: 1,
      short_label: 'Nhào đất',
      title: 'Bước 01: Chọn và luyện đất sét sông Thu Bồn',
      description:
        'Đất sét phù sa được khai thác, phơi khô, đập mịn và nhào luyện kỹ với nước để đạt độ dẻo hoàn hảo.',
      media_url:
        'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
      attribution_name: 'Nghệ nhân Trần Văn Bảy & Cộng đồng gốm Thanh Hà',
      consent_verified: true,
    },
  });

  await prisma.craftStep.upsert({
    where: { id: 'cs-th-2' },
    update: {},
    create: {
      id: 'cs-th-2',
      village_id: 'v-thanh-ha',
      step_order: 2,
      short_label: 'Tạo hình',
      title: 'Bước 02: Chuốt gốm trên bàn xoay gỗ',
      description:
        'Nghệ nhân dùng đôi tay cảm nhận độ dày mỏng trên bàn xoay gỗ để tạo dáng bình, ấm mà không cần khuôn.',
      media_url:
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80',
      attribution_name: 'Nghệ nhân Trần Văn Bảy & Cộng đồng gốm Thanh Hà',
      consent_verified: true,
    },
  });

  // 4. Artisans (Published + Draft awaiting consent to demonstrate guardrails)
  await prisma.artisan.upsert({
    where: { id: 'art-tran-van-bay' },
    update: {},
    create: {
      id: 'art-tran-van-bay',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      attribution_name: 'Nghệ nhân Trần Văn Bảy',
      honorific_title: 'Nghệ nhân ưu tú',
      years_of_craft: 42,
      avatar_url:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
      quote:
        'Nghề gốm không chỉ là công việc, mà còn là linh hồn của quê hương tôi.',
      bio: 'Với hơn 40 năm gắn bó cùng nghề gốm Thanh Hà, nghệ nhân Trần Văn Bảy luôn nỗ lực gìn giữ kỹ thuật chuốt tay trên bàn xoay gỗ và truyền nghề cho thế hệ trẻ.',
      story_title: 'Câu chuyện đời nghề',
      story_excerpt:
        'Từ cậu bé làng gốm bên sông Thu Bồn đến người nghệ nhân lặng lẽ giữ lửa lò bầu suốt bốn thập kỷ...',
      video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      video_duration: '04:18',
      video_subtitle_preview:
        'Phụ đề tiếng Việt: "Mỗi nắm đất sét sông Thu Bồn đều cần sự kiên nhẫn..."',
      workshop_address: 'Khối Nam Diêu, phường Thanh Hà, TP. Hội An, tỉnh Quảng Nam',
      etiquette_notes: [
        'Xin phép nghệ nhân trước khi chụp ảnh hoặc quay phim cận cảnh.',
        'Không chạm tay vào sản phẩm gốm mộc đang phơi nắng ngoài sân.',
      ],
      consent_verified: true,
      consent_signed_date: '2026-11-20',
      status: 'PUBLISHED',
    },
  });

  await prisma.artisan.upsert({
    where: { id: 'art-draft-pending-consent' },
    update: {},
    create: {
      id: 'art-draft-pending-consent',
      village_id: 'v-kim-bong',
      village_name: 'Làng mộc Kim Bồng',
      attribution_name: 'Nghệ nhân Lê Văn Hùng',
      honorific_title: 'Nghệ nhân làng nghề',
      years_of_craft: 30,
      avatar_url:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
      quote: 'Gỗ có thớ, nghề có đạo.',
      bio: 'Hồ sơ phỏng vấn hiện trường đang chờ nghệ nhân xem trước và ký phiếu đồng thuận xuất bản.',
      story_title: 'Ký ức thước tầm Kim Bồng',
      story_excerpt: 'Bản nháp phỏng vấn hiện trường chưa xuất bản công khai.',
      video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      video_duration: '03:40',
      video_subtitle_preview: 'Đang biên tập phụ đề tiếng Việt...',
      workshop_address: 'Xã Cẩm Kim, TP. Hội An, tỉnh Quảng Nam',
      etiquette_notes: ['Xin phép trước khi ghi hình tại xưởng.'],
      consent_verified: false,
      status: 'DRAFT',
    },
  });

  // 5. Glossary Terms
  await prisma.glossaryTerm.upsert({
    where: { id: 'gl-ban-xoay' },
    update: {},
    create: {
      id: 'gl-ban-xoay',
      village_id: 'v-thanh-ha',
      term: 'Bàn xoay gỗ',
      category: 'Công cụ',
      definition:
        'Dụng cụ xoay thủ công bằng gỗ đặt sát mặt đất, dùng chân đẩy tạo lực quay để nghệ nhân chuốt tạo hình gốm bằng tay.',
      example_context: 'Nghệ nhân Thanh Hà chuốt gốm hoàn toàn bằng bàn xoay gỗ không dùng điện.',
    },
  });

  // 6. Heritage Badge & Quiz Questions for Thanh Hà
  await prisma.heritageBadge.upsert({
    where: { id: 'badge-thanh-ha' },
    update: {},
    create: {
      id: 'badge-thanh-ha',
      village_id: 'v-thanh-ha',
      name: 'Người giữ lửa gốm Thanh Hà',
      subtitle: 'Hoàn thành bài kiểm tra di sản gốm đất nung bên sông Thu Bồn',
      icon_key: 'pottery',
      points: 50,
      requirement_text: 'Đạt từ 80% trở lên trong Quiz Làng gốm Thanh Hà',
    },
  });

  const quizQuestions = [
    {
      id: 'q-th-1',
      village_id: 'v-thanh-ha',
      category_label: 'Lịch sử',
      question: 'Làng gốm Thanh Hà nằm bên dòng sông nào của tỉnh Quảng Nam?',
      options: ['Sông Hàn', 'Sông Thu Bồn', 'Sông Hương', 'Sông Hồng'],
      correct_index: 1,
      explanation:
        'Làng gốm Thanh Hà hình thành từ thế kỷ XVI bên bờ sông Thu Bồn, tận dụng nguồn đất sét phù sa mịn đặc trưng.',
    },
    {
      id: 'q-th-2',
      village_id: 'v-thanh-ha',
      category_label: 'Kỹ thuật',
      question: 'Đặc trưng nổi bật của gốm truyền thống Thanh Hà là gì?',
      options: [
        'Gốm đất nung mộc không tráng men hóa học',
        'Gốm men lam vẽ vàng',
        'Gốm đúc khuôn công nghiệp',
        'Gốm sứ trắng nung bằng lò điện',
      ],
      correct_index: 0,
      explanation:
        'Gốm Thanh Hà nổi tiếng với chất gốm đất nung mộc, không tráng men, mang sắc đỏ cam ấm áp tự nhiên sau khi nung lò bầu.',
    },
  ];

  for (const q of quizQuestions) {
    await prisma.quizQuestion.upsert({
      where: { id: q.id },
      update: {},
      create: q,
    });
  }

  console.log('[Seed] Done! Seeded users, villages, craft steps, artisans, glossary, badges, and quizzes.');
}

main()
  .catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
