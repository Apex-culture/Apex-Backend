import { Readable } from 'stream';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('msedge-tts', () => ({
  OUTPUT_FORMAT: {
    AUDIO_24KHZ_48KBITRATE_MONO_MP3: 'audio-24khz-48kbitrate-mono-mp3',
  },
  MsEdgeTTS: class MockMsEdgeTTS {
    async setMetadata() {}
    toStream(text: string) {
      return {
        audioStream: Readable.from([Buffer.from(`MP3:${text.slice(0, 32)}`)]),
        metadataStream: null,
      };
    }
    close() {}
  },
}));

// In-memory store for deterministic integration tests without requiring a live DB
const store = vi.hoisted(() => {
  type MockUser = {
    id: string;
    name: string;
    handle: string;
    email: string;
    password_hash: string;
    role: 'explorer' | 'teacher' | 'contributor' | 'admin';
    avatar_initials: string;
    points: number;
    completed_lessons: string[];
    saved_village_ids: string[];
    saved_media_ids: string[];
    visited_village_ids: string[];
    badges: Array<{
      id: string;
      user_id: string;
      badge_id: string;
      village_id: string;
      score: number;
      earned_at: Date;
    }>;
  };

  const badges = [
    {
      id: 'badge-thanh-ha',
      village_id: 'v-thanh-ha',
      name: 'Huy hiệu Gốm Thanh Hà',
      subtitle: 'Hiểu biết về gốm đất nung sông Thu Bồn',
      icon_key: 'pottery',
      points: 50,
      requirement_text: 'Đạt >= 80% bài trắc nghiệm Làng gốm Thanh Hà',
      created_at: new Date('2026-01-01T00:00:00Z'),
    },
    {
      id: 'badge-non-nuoc',
      village_id: 'v-non-nuoc',
      name: 'Huy hiệu Đá Non Nước',
      subtitle: 'Am hiểu điêu khắc đá Ngũ Hành Sơn',
      icon_key: 'stone',
      points: 40,
      requirement_text: 'Đạt >= 80% bài trắc nghiệm Làng đá Non Nước',
      created_at: new Date('2026-01-01T00:00:00Z'),
    },
  ];

  const villages = [
    {
      id: 'v-thanh-ha',
      slug: 'gom-thanh-ha',
      name: 'Làng gốm Thanh Hà',
      province: 'Quảng Nam',
      district: 'Hội An',
      region: 'Miền Trung',
      category: 'Gốm',
      short_description: 'Làng gốm đất nung mộc bên sông Thu Bồn.',
      status: 'PUBLISHED',
      featured: true,
    },
    {
      id: 'v-non-nuoc',
      slug: 'da-non-nuoc',
      name: 'Làng đá Non Nước',
      province: 'Đà Nẵng',
      district: 'Ngũ Hành Sơn',
      region: 'Miền Trung',
      category: 'Đá',
      short_description: 'Làng điêu khắc đá mỹ nghệ truyền thống.',
      status: 'PUBLISHED',
      featured: false,
    },
    {
      id: 'v-draft',
      slug: 'lang-nhap',
      name: 'Làng nháp chưa xuất bản',
      province: 'Hà Nội',
      district: 'Ba Đình',
      region: 'Miền Bắc',
      category: 'Gốm',
      short_description: 'Bản nháp nội bộ.',
      status: 'DRAFT',
      featured: false,
    },
  ];

  const craftSteps = [
    {
      id: 'cs-1',
      village_id: 'v-thanh-ha',
      step_order: 1,
      title: 'Làm đất phù sa',
      consent_verified: true,
    },
    {
      id: 'cs-unconsented',
      village_id: 'v-thanh-ha',
      step_order: 2,
      title: 'Bước chưa đồng thuận',
      consent_verified: false,
    },
  ];

  const artisans = [
    {
      id: 'art-1',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      attribution_name: 'Nghệ nhân Nguyễn Văn Bảy',
      honorific_title: 'Nghệ nhân ưu tú',
      years_of_craft: 45,
      story_title: 'Giữ lửa lò bầu bên sông Thu Bồn',
      consent_verified: true,
      status: 'PUBLISHED',
    },
    {
      id: 'art-no-consent',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      attribution_name: 'Nghệ nhân Chưa Đồng Thuận',
      honorific_title: 'Nghệ nhân',
      years_of_craft: 20,
      story_title: 'Chưa xác nhận đồng thuận',
      consent_verified: false,
      status: 'PUBLISHED',
    },
    {
      id: 'art-draft',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      attribution_name: 'Nghệ nhân Bản Nháp',
      honorific_title: 'Nghệ nhân',
      years_of_craft: 15,
      story_title: 'Hồ sơ nháp',
      consent_verified: true,
      status: 'DRAFT',
    },
  ];

  const glossaryTerms = [
    {
      id: 'gl-1',
      village_id: 'v-thanh-ha',
      term: 'Chuốt bàn xoay',
      category: 'Kỹ thuật',
      definition: 'Kỹ thuật tạo hình gốm bằng tay trên bàn xoay gỗ.',
      example_context: 'Nghệ nhân chuốt bàn xoay đều tay.',
    },
    {
      id: 'gl-draft',
      village_id: 'v-draft',
      term: 'Thuật ngữ nháp',
      category: 'Kỹ thuật',
      definition: 'Thuộc làng nháp.',
      example_context: 'Không được hiển thị công khai.',
    },
  ];

  const media = [
    {
      id: 'media-1',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      artisan_id: 'art-1',
      title: 'Chuốt gốm bàn xoay gỗ',
      subtitle: 'Quy trình thủ công tại Thanh Hà',
      type: 'Video',
      topic: 'Quy trình',
      attribution_name: 'Nghệ nhân Nguyễn Văn Bảy',
      summary: 'Video ghi lại quy trình chuốt gốm truyền thống.',
      created_at: new Date('2026-01-02T00:00:00Z'),
    },
    {
      id: 'media-unconsented-artisan',
      village_id: 'v-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      artisan_id: 'art-no-consent',
      title: 'Tư liệu nghệ nhân chưa đồng thuận',
      subtitle: 'Không được phép công khai',
      type: 'Hình ảnh',
      topic: 'Lịch sử',
      attribution_name: 'Nghệ nhân Chưa Đồng Thuận',
      summary: 'Không được lộ ra API công khai.',
      created_at: new Date('2026-01-03T00:00:00Z'),
    },
    {
      id: 'media-draft-village',
      village_id: 'v-draft',
      village_name: 'Làng nháp chưa xuất bản',
      artisan_id: null,
      title: 'Tư liệu làng nháp',
      subtitle: 'Bản nháp',
      type: 'Tài liệu',
      topic: 'Lịch sử',
      attribution_name: 'Biên tập viên',
      summary: 'Thuộc làng nháp.',
      created_at: new Date('2026-01-04T00:00:00Z'),
    },
  ];

  const learningPacks = [
    {
      id: 'pack-thanh-ha',
      village_id: 'v-thanh-ha',
      village_slug: 'gom-thanh-ha',
      village_name: 'Làng gốm Thanh Hà',
      title: 'Bộ thẻ Gốm Thanh Hà',
      estimated_minutes: 5,
      badge_id: 'badge-thanh-ha',
      cards: [{ id: 'c-1', title: 'Đất sét phù sa' }],
    },
    {
      id: 'pack-draft',
      village_id: 'v-draft',
      village_slug: 'lang-nhap',
      village_name: 'Làng nháp chưa xuất bản',
      title: 'Bộ thẻ nháp',
      estimated_minutes: 3,
      badge_id: 'badge-draft',
      cards: [],
    },
  ];

  const quizQuestions = [
    {
      id: 'q-nn-1',
      village_id: 'v-non-nuoc',
      category_label: 'Lịch sử',
      question: 'Làng đá Non Nước nằm ở đâu?',
      options: ['Ngũ Hành Sơn, Đà Nẵng', 'Hội An', 'Huế', 'Hà Nội'],
      correct_index: 0,
      explanation: 'Làng đá Non Nước tọa lạc dưới chân núi Ngũ Hành Sơn, Đà Nẵng.',
      created_at: new Date('2026-01-01T00:00:00Z'),
    },
    {
      id: 'q-nn-2',
      village_id: 'v-non-nuoc',
      category_label: 'Kỹ thuật',
      question: 'Nguyên liệu truyền thống của làng đá Non Nước là gì?',
      options: ['Gỗ mít', 'Đá cẩm thạch', 'Đất sét', 'Tre nứa'],
      correct_index: 1,
      explanation: 'Nghệ nhân Non Nước sử dụng đá cẩm thạch để điêu khắc.',
      created_at: new Date('2026-01-02T00:00:00Z'),
    },
    {
      id: 'q-nn-3',
      village_id: 'v-non-nuoc',
      category_label: 'Di sản',
      question: 'Nghề điêu khắc đá Non Nước được công nhận di sản cấp nào?',
      options: ['Cấp xã', 'Cấp tỉnh', 'Di sản văn hóa phi vật thể quốc gia', 'Chưa công nhận'],
      correct_index: 2,
      explanation: 'Được công nhận Di sản văn hóa phi vật thể quốc gia.',
      created_at: new Date('2026-01-03T00:00:00Z'),
    },
    {
      id: 'q-nn-4',
      village_id: 'v-non-nuoc',
      category_label: 'Đạo đức',
      question: 'Khi tham quan xưởng đá nên làm gì?',
      options: ['Tự ý leo lên tượng', 'Xin phép nghệ nhân trước khi quay chụp', 'Vứt rác', 'Sờ vào tượng đang tạc'],
      correct_index: 1,
      explanation: 'Luôn tôn trọng không gian lao động và xin phép nghệ nhân.',
      created_at: new Date('2026-01-04T00:00:00Z'),
    },
    {
      id: 'q-nn-5',
      village_id: 'v-non-nuoc',
      category_label: 'Công cụ',
      question: 'Dụng cụ cơ bản để tạc đá thủ công là gì?',
      options: ['Bàn xoay gốm', 'Đục và búa', 'Khung cửi', 'Bút lông'],
      correct_index: 1,
      explanation: 'Nghệ nhân dùng đục và búa để tạo khối và chạm khắc.',
      created_at: new Date('2026-01-05T00:00:00Z'),
    },
  ];

  return {
    users: [] as MockUser[],
    feedbacks: [] as Array<{ id: string; user_id: string | null; message: string; category: string; status: string; created_at: Date }>,
    contributions: [] as Array<{
      id: string;
      title: string;
      description: string;
      village_id: string;
      village_name: string;
      type: string;
      media_url: string;
      attribution_name: string;
      contributor_role: string;
      source_note: string;
      consent_verified: boolean;
      status: string;
      reviewer_note: string | null;
      submitted_by_id: string | null;
      submitted_at: Date;
    }>,
    badges,
    villages,
    craftSteps,
    artisans,
    glossaryTerms,
    media,
    learningPacks,
    quizQuestions,
    seq: 1,
  };
});

vi.mock('../src/lib/prisma', () => {
  const buildUserResult = (user: (typeof store.users)[number], include?: any) => {
    if (!include?.badges) return { ...user };
    return {
      ...user,
      badges: user.badges.map((ub) => ({
        ...ub,
        ...(include.badges.include?.badge
          ? { badge: store.badges.find((b) => b.id === ub.badge_id) }
          : {}),
      })),
    };
  };

  const client: any = {
    user: {
      findUnique: async ({ where, include }: any) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        return found ? buildUserResult(found, include) : null;
      },
      create: async ({ data, include }: any) => {
        const created = {
          id: data.id ?? `user-${store.seq++}`,
          name: data.name,
          handle: data.handle,
          email: data.email,
          password_hash: data.password_hash,
          role: data.role ?? 'explorer',
          avatar_initials: data.avatar_initials,
          points: data.points ?? 0,
          completed_lessons: data.completed_lessons ?? [],
          saved_village_ids: data.saved_village_ids ?? [],
          saved_media_ids: data.saved_media_ids ?? [],
          visited_village_ids: data.visited_village_ids ?? [],
          badges: [],
        };
        store.users.push(created);
        return buildUserResult(created, include);
      },
      update: async ({ where, data }: any) => {
        const user = store.users.find((u) => u.id === where.id);
        if (!user) throw new Error('User not found');
        if (data.saved_village_ids !== undefined) user.saved_village_ids = data.saved_village_ids;
        if (data.saved_media_ids !== undefined) user.saved_media_ids = data.saved_media_ids;
        if (data.visited_village_ids !== undefined) user.visited_village_ids = data.visited_village_ids;
        if (data.completed_lessons !== undefined) user.completed_lessons = data.completed_lessons;
        if (data.points?.increment !== undefined) user.points += data.points.increment;
        return { ...user };
      },
    },
    village: {
      findUnique: async ({ where }: any) =>
        store.villages.find((v) => v.id === where.id) ?? null,
      count: async ({ where }: any = {}) =>
        store.villages.filter((v) => !where?.status || v.status === where.status).length,
      create: async ({ data }: any) => {
        const created = {
          id: data.id ?? `v-${store.seq++}`,
          ...data,
        };
        store.villages.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const v = store.villages.find((item) => item.id === where.id);
        if (!v) throw new Error('Village not found');
        Object.assign(v, data);
        return v;
      },
      delete: async ({ where }: any) => {
        const idx = store.villages.findIndex((item) => item.id === where.id);
        if (idx === -1) throw new Error('Village not found');
        const [removed] = store.villages.splice(idx, 1);
        return removed;
      },
      findFirst: async ({ where, include }: any) => {
        const found =
          store.villages.find(
            (v) =>
              (!where.id || v.id === where.id) &&
              (!where.slug || v.slug === where.slug) &&
              (!where.status || v.status === where.status)
          ) ?? null;
        if (!found) return null;
        if (!include) return found;
        return {
          ...found,
          ...(include.craft_steps
            ? {
                craft_steps: store.craftSteps.filter(
                  (cs) =>
                    cs.village_id === found.id &&
                    (include.craft_steps.where?.consent_verified === undefined ||
                      cs.consent_verified === include.craft_steps.where.consent_verified)
                ),
              }
            : {}),
          ...(include.artisans
            ? {
                artisans: store.artisans.filter(
                  (a) =>
                    a.village_id === found.id &&
                    (!include.artisans.where?.status || a.status === include.artisans.where.status) &&
                    (include.artisans.where?.consent_verified === undefined ||
                      a.consent_verified === include.artisans.where.consent_verified)
                ),
              }
            : {}),
          ...(include.glossary_terms
            ? {
                glossary_terms: store.glossaryTerms.filter((g) => g.village_id === found.id),
              }
            : {}),
        };
      },
      findMany: async ({ where, include }: any) => {
        const ids: string[] | undefined = where?.id?.in;
        const rows = store.villages.filter(
          (v) =>
            (!ids || ids.includes(v.id)) &&
            (!where?.status || v.status === where.status) &&
            (!where?.region || v.region === where.region) &&
            (!where?.category || v.category === where.category) &&
            (where?.featured === undefined || v.featured === where.featured)
        );
        if (!include?.craft_steps) return rows;
        return rows.map((v) => ({
          ...v,
          craft_steps: store.craftSteps.filter(
            (cs) =>
              cs.village_id === v.id &&
              (include.craft_steps.where?.consent_verified === undefined ||
                cs.consent_verified === include.craft_steps.where.consent_verified)
          ),
        }));
      },
    },
    artisan: {
      findUnique: async ({ where }: any) =>
        store.artisans.find((a) => a.id === where.id) ?? null,
      count: async ({ where }: any = {}) =>
        store.artisans.filter(
          (a) =>
            (!where?.status || a.status === where.status) &&
            (where?.consent_verified === undefined ||
              a.consent_verified === where.consent_verified)
        ).length,
      create: async ({ data }: any) => {
        const created = { id: data.id ?? `art-${store.seq++}`, ...data };
        store.artisans.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const a = store.artisans.find((item) => item.id === where.id);
        if (!a) throw new Error('Artisan not found');
        Object.assign(a, data);
        return a;
      },
      findFirst: async ({ where, include }: any) => {
        const found =
          store.artisans.find((a) => {
            const v = store.villages.find((vil) => vil.id === a.village_id);
            return (
              (!where.id || a.id === where.id) &&
              (!where.status || a.status === where.status) &&
              (where.consent_verified === undefined ||
                a.consent_verified === where.consent_verified) &&
              (!where.village?.status || v?.status === where.village.status)
            );
          }) ?? null;
        if (!found) return null;
        if (!include?.village) return found;
        const village = store.villages.find((v) => v.id === found.village_id) ?? null;
        return { ...found, village };
      },
      findMany: async ({ where }: any) => {
        return store.artisans.filter((a) => {
          const v = store.villages.find((vil) => vil.id === a.village_id);
          return (
            (!where?.status || a.status === where.status) &&
            (where?.consent_verified === undefined ||
              a.consent_verified === where.consent_verified) &&
            (!where?.village_id || a.village_id === where.village_id) &&
            (!where?.village?.status || v?.status === where.village.status)
          );
        });
      },
    },
    glossaryTerm: {
      count: async () => store.glossaryTerms.length,
      create: async ({ data }: any) => {
        const created = { id: `gl-${store.seq++}`, ...data };
        store.glossaryTerms.push(created);
        return created;
      },
      delete: async ({ where }: any) => {
        const idx = store.glossaryTerms.findIndex((g) => g.id === where.id);
        if (idx === -1) throw new Error('GlossaryTerm not found');
        const [removed] = store.glossaryTerms.splice(idx, 1);
        return removed;
      },
      findMany: async ({ where }: any) => {
        return store.glossaryTerms.filter((g) => {
          const v = store.villages.find((vil) => vil.id === g.village_id);
          return (
            (!where?.village_id || g.village_id === where.village_id) &&
            (!where?.category || g.category === where.category) &&
            (!where?.village?.status || v?.status === where.village.status)
          );
        });
      },
    },
    libraryMediaItem: {
      findUnique: async ({ where }: any) =>
        store.media.find((m) => m.id === where.id) ?? null,
      findMany: async ({ where }: any) => {
        const ids: string[] | undefined = where?.id?.in;
        return store.media.filter((m) => {
          const v = store.villages.find((vil) => vil.id === m.village_id);
          const a = m.artisan_id ? store.artisans.find((art) => art.id === m.artisan_id) : null;
          const artisanAllowed =
            !where?.OR ||
            m.artisan_id === null ||
            (a?.status === 'PUBLISHED' && a?.consent_verified === true);
          return (
            (!ids || ids.includes(m.id)) &&
            (!where?.village_id || m.village_id === where.village_id) &&
            (!where?.type || m.type === where.type) &&
            (!where?.topic || m.topic === where.topic) &&
            (!where?.village?.status || v?.status === where.village.status) &&
            artisanAllowed
          );
        });
      },
    },
    heritageBadge: {
      findFirst: async ({ where }: any) =>
        store.badges.find((b) => !where?.village_id || b.village_id === where.village_id) ?? null,
      findMany: async ({ where }: any = {}) =>
        store.badges
          .filter((b) => {
            const v = store.villages.find((vil) => vil.id === b.village_id);
            return !where?.village?.status || v?.status === where.village.status;
          })
          .sort((a, b) => b.points - a.points),
    },
    learningPack: {
      findUnique: async ({ where }: any) =>
        store.learningPacks.find((p) => p.id === where.id) ?? null,
      findFirst: async ({ where }: any) =>
        store.learningPacks.find((p) => {
          const v = store.villages.find((vil) => vil.id === p.village_id);
          return (
            (!where?.village_slug || p.village_slug === where.village_slug) &&
            (!where?.village?.status || v?.status === where.village.status)
          );
        }) ?? null,
      findMany: async ({ where }: any = {}) =>
        store.learningPacks.filter((p) => {
          const v = store.villages.find((vil) => vil.id === p.village_id);
          return !where?.village?.status || v?.status === where.village.status;
        }),
    },
    quizQuestion: {
      count: async () => store.quizQuestions.length,
      create: async ({ data }: any) => {
        const created = { id: `q-${store.seq++}`, ...data, created_at: new Date() };
        store.quizQuestions.push(created);
        return created;
      },
      delete: async ({ where }: any) => {
        const idx = store.quizQuestions.findIndex((q) => q.id === where.id);
        if (idx === -1) throw new Error('QuizQuestion not found');
        const [removed] = store.quizQuestions.splice(idx, 1);
        return removed;
      },
      findMany: async ({ where }: any = {}) =>
        store.quizQuestions.filter((q) => {
          const v = store.villages.find((vil) => vil.id === q.village_id);
          return (
            (!where?.village_id || q.village_id === where.village_id) &&
            (!where?.village?.status || v?.status === where.village.status)
          );
        }),
    },
    userBadge: {
      findUnique: async ({ where }: any) => {
        const key = where?.user_id_badge_id;
        if (!key) return null;
        const user = store.users.find((u) => u.id === key.user_id);
        return user?.badges.find((b) => b.badge_id === key.badge_id) ?? null;
      },
      create: async ({ data }: any) => {
        const user = store.users.find((u) => u.id === data.user_id);
        if (!user) throw new Error('User not found');
        const created = {
          id: `ub-${store.seq++}`,
          user_id: data.user_id,
          badge_id: data.badge_id,
          village_id: data.village_id,
          score: data.score,
          earned_at: new Date(),
        };
        user.badges.push(created);
        return created;
      },
    },
    contributionSubmission: {
      count: async ({ where }: any = {}) =>
        store.contributions.filter((c) => !where?.status || c.status === where.status).length,
      findUnique: async ({ where }: any) =>
        store.contributions.find((c) => c.id === where.id) ?? null,
      findMany: async ({ where }: any = {}) =>
        store.contributions.filter(
          (c) =>
            (!where?.submitted_by_id || c.submitted_by_id === where.submitted_by_id) &&
            (!where?.status || c.status === where.status)
        ),
      create: async ({ data }: any) => {
        const created = {
          id: `contrib-${store.seq++}`,
          ...data,
          reviewer_note: data.reviewer_note ?? null,
          submitted_at: new Date(),
        };
        store.contributions.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const c = store.contributions.find((item) => item.id === where.id);
        if (!c) throw new Error('Contribution not found');
        Object.assign(c, data);
        return c;
      },
    },
    supportFeedback: {
      count: async ({ where }: any = {}) =>
        store.feedbacks.filter((f) => !where?.status || f.status === where.status).length,
      findMany: async () => [...store.feedbacks],
      create: async ({ data }: any) => {
        const item = {
          id: `fb-${store.seq++}`,
          user_id: data.user_id ?? null,
          message: data.message,
          category: data.category,
          status: 'OPEN',
          created_at: new Date(),
        };
        store.feedbacks.push(item);
        return item;
      },
    },
    $transaction: async (fnOrOps: any) => {
      if (typeof fnOrOps === 'function') {
        return fnOrOps(client);
      }
      return Promise.all(fnOrOps);
    },
  };

  return { prisma: client };
});

import { createApp } from '../src/app';
import { signAccessToken } from '../src/shared/middleware/auth.middleware';

const app = createApp();

describe('Apex Backend 5 Role Gateways & Security Guardrails', () => {
  beforeEach(async () => {
    store.users.length = 0;
    store.feedbacks.length = 0;
    store.seq = 1;

    const hash = await bcrypt.hash('Explorer@123', 10);
    store.users.push({
      id: 'user-explorer-1',
      name: 'Nguyễn Minh Anh',
      handle: '@minhanh',
      email: 'explorer@apex-heritage.vn',
      password_hash: hash,
      role: 'explorer',
      avatar_initials: 'NA',
      points: 50,
      completed_lessons: [],
      saved_village_ids: [],
      saved_media_ids: [],
      visited_village_ids: [],
      badges: [
        {
          id: 'ub-1',
          user_id: 'user-explorer-1',
          badge_id: 'badge-thanh-ha',
          village_id: 'v-thanh-ha',
          score: 90,
          earned_at: new Date('2026-01-10T00:00:00Z'),
        },
      ],
    });
  });

  it('GET /health returns 200 with Apex mission metadata', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('apex-backend');
  });

  it('Public Gateway: GET /api/v1/support/faqs is accessible without login', async () => {
    const res = await request(app).get('/api/v1/support/faqs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('Explorer Gateway: GET /api/v1/explorer/saved requires JWT (401)', async () => {
    const res = await request(app).get('/api/v1/explorer/saved');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('Contributor Gateway: GET /api/v1/contributor/contributions requires JWT (401)', async () => {
    const res = await request(app).get('/api/v1/contributor/contributions');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('Admin Gateway: returns 401 without token and 403 for explorer role', async () => {
    const noAuth = await request(app).get('/api/v1/admin/dashboard');
    expect(noAuth.status).toBe(401);

    const explorerToken = signAccessToken({
      sub: 'user-explorer-1',
      email: 'explorer@apex-heritage.vn',
      role: 'explorer',
    });

    const forbidden = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${explorerToken}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
  });

  it('Ethical Guardrail: blocks admin creating PUBLISHED artisan when consent_verified is false (422)', async () => {
    const adminToken = signAccessToken({
      sub: 'user-admin-1',
      email: 'admin@apex-heritage.vn',
      role: 'admin',
    });

    const res = await request(app)
      .post('/api/v1/admin/artisans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        village_id: 'v-thanh-ha',
        village_name: 'Làng gốm Thanh Hà',
        attribution_name: 'Nghệ nhân thử nghiệm',
        honorific_title: 'Nghệ nhân ưu tú',
        years_of_craft: 30,
        avatar_url: 'https://example.com/avatar.jpg',
        quote: 'Giữ lửa nghề truyền thống.',
        bio: 'Hồ sơ kiểm thử quy tắc chặn xuất bản khi thiếu đồng thuận.',
        story_title: 'Câu chuyện giữ nghề',
        story_excerpt: 'Trích đoạn câu chuyện nghề truyền thống.',
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        video_duration: '03:00',
        video_subtitle_preview: 'Phụ đề tiếng Việt',
        workshop_address: 'Thanh Hà, Hội An, Quảng Nam',
        etiquette_notes: ['Xin phép trước khi chụp ảnh'],
        consent_verified: false,
        status: 'PUBLISHED',
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ETHICAL_GUARDRAIL_BLOCKED');
  });

  it('Auth Gateway: returns 400 validation error for invalid register payload', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for unknown endpoints', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Auth Module Integration Tests (/api/v1/auth)', () => {
  beforeEach(async () => {
    store.users.length = 0;
    store.seq = 1;
    const hash = await bcrypt.hash('Explorer@123', 10);
    store.users.push({
      id: 'user-explorer-1',
      name: 'Nguyễn Minh Anh',
      handle: '@minhanh',
      email: 'explorer@apex-heritage.vn',
      password_hash: hash,
      role: 'explorer',
      avatar_initials: 'NA',
      points: 50,
      completed_lessons: [],
      saved_village_ids: [],
      saved_media_ids: [],
      visited_village_ids: [],
      badges: [
        {
          id: 'ub-1',
          user_id: 'user-explorer-1',
          badge_id: 'badge-thanh-ha',
          village_id: 'v-thanh-ha',
          score: 90,
          earned_at: new Date('2026-01-10T00:00:00Z'),
        },
      ],
    });
  });

  it('POST /register creates user, hashes password, returns JWT and 409 on duplicate email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Trần Văn Nam',
      email: 'nam.tran@apex-heritage.vn',
      password: 'Password@123',
      role: 'explorer',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.email).toBe('nam.tran@apex-heritage.vn');
    expect(res.body.data.user.password_hash).toBeUndefined();
    expect(res.body.data.user.avatar_initials).toBe('TN');

    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Trần Văn Nam',
      email: 'nam.tran@apex-heritage.vn',
      password: 'Password@123',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('POST /login returns JWT on valid credentials and 401 on wrong password', async () => {
    const ok = await request(app).post('/api/v1/auth/login').send({
      email: 'explorer@apex-heritage.vn',
      password: 'Explorer@123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.success).toBe(true);
    expect(typeof ok.body.data.token).toBe('string');
    expect(ok.body.data.user.unlocked_badges).toEqual(['badge-thanh-ha']);

    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'explorer@apex-heritage.vn',
      password: 'WrongPassword',
    });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('GET /me returns authenticated profile with badge details and 401 without token', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const token = signAccessToken({
      sub: 'user-explorer-1',
      email: 'explorer@apex-heritage.vn',
      role: 'explorer',
    });

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(me.status).toBe(200);
    expect(me.body.success).toBe(true);
    expect(me.body.data.id).toBe('user-explorer-1');
    expect(me.body.data.unlocked_badges).toEqual(['badge-thanh-ha']);
    expect(me.body.data.badges).toHaveLength(1);
    expect(me.body.data.badges[0].name).toBe('Huy hiệu Gốm Thanh Hà');
    expect(me.body.data.badges[0].score).toBe(90);
  });
});

describe('Explorer Module Integration Tests (/api/v1/explorer)', () => {
  let token: string;

  beforeEach(async () => {
    store.users.length = 0;
    store.feedbacks.length = 0;
    store.seq = 1;
    const hash = await bcrypt.hash('Explorer@123', 10);
    store.users.push({
      id: 'user-explorer-1',
      name: 'Nguyễn Minh Anh',
      handle: '@minhanh',
      email: 'explorer@apex-heritage.vn',
      password_hash: hash,
      role: 'explorer',
      avatar_initials: 'NA',
      points: 50,
      completed_lessons: [],
      saved_village_ids: [],
      saved_media_ids: [],
      visited_village_ids: [],
      badges: [
        {
          id: 'ub-1',
          user_id: 'user-explorer-1',
          badge_id: 'badge-thanh-ha',
          village_id: 'v-thanh-ha',
          score: 90,
          earned_at: new Date('2026-01-10T00:00:00Z'),
        },
      ],
    });
    token = signAccessToken({
      sub: 'user-explorer-1',
      email: 'explorer@apex-heritage.vn',
      role: 'explorer',
    });
  });

  it('toggles saved villages and media, returns populated saved collection, and 404 on unknown resource', async () => {
    const saveVillage = await request(app)
      .post('/api/v1/explorer/saved/villages/v-thanh-ha')
      .set('Authorization', `Bearer ${token}`);
    expect(saveVillage.status).toBe(200);
    expect(saveVillage.body.data.saved).toBe(true);
    expect(saveVillage.body.data.saved_village_ids).toEqual(['v-thanh-ha']);

    const saveMedia = await request(app)
      .post('/api/v1/explorer/saved/media/media-1')
      .set('Authorization', `Bearer ${token}`);
    expect(saveMedia.status).toBe(200);
    expect(saveMedia.body.data.saved).toBe(true);
    expect(saveMedia.body.data.saved_media_ids).toEqual(['media-1']);

    const saved = await request(app)
      .get('/api/v1/explorer/saved')
      .set('Authorization', `Bearer ${token}`);
    expect(saved.status).toBe(200);
    expect(saved.body.data.villages).toHaveLength(1);
    expect(saved.body.data.media).toHaveLength(1);

    const unsaveVillage = await request(app)
      .post('/api/v1/explorer/saved/villages/v-thanh-ha')
      .set('Authorization', `Bearer ${token}`);
    expect(unsaveVillage.status).toBe(200);
    expect(unsaveVillage.body.data.saved).toBe(false);
    expect(unsaveVillage.body.data.saved_village_ids).toEqual([]);

    const missingVillage = await request(app)
      .post('/api/v1/explorer/saved/villages/v-unknown')
      .set('Authorization', `Bearer ${token}`);
    expect(missingVillage.status).toBe(404);
    expect(missingVillage.body.error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('records village visits in most-recent-first order and returns exploration history', async () => {
    await request(app)
      .post('/api/v1/explorer/history/villages/v-thanh-ha')
      .set('Authorization', `Bearer ${token}`);
    const second = await request(app)
      .post('/api/v1/explorer/history/villages/v-non-nuoc')
      .set('Authorization', `Bearer ${token}`);

    expect(second.status).toBe(200);
    expect(second.body.data.visited_village_ids).toEqual(['v-non-nuoc', 'v-thanh-ha']);

    const history = await request(app)
      .get('/api/v1/explorer/history')
      .set('Authorization', `Bearer ${token}`);
    expect(history.status).toBe(200);
    expect(history.body.data.villages.map((v: { id: string }) => v.id)).toEqual([
      'v-non-nuoc',
      'v-thanh-ha',
    ]);
  });

  it('returns achievements with progress percent and badge unlock state', async () => {
    const res = await request(app)
      .get('/api/v1/explorer/achievements')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.points).toBe(50);
    expect(res.body.data.unlocked_count).toBe(1);
    expect(res.body.data.total_badges).toBe(2);
    expect(res.body.data.progress_percent).toBe(50);
    expect(res.body.data.badges).toHaveLength(2);
  });

  it('completes learning pack (+20 points, idempotent on repeat)', async () => {
    const first = await request(app)
      .post('/api/v1/explorer/learning-packs/pack-thanh-ha/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body.data.already_completed).toBe(false);
    expect(first.body.data.points).toBe(70);

    const repeat = await request(app)
      .post('/api/v1/explorer/learning-packs/pack-thanh-ha/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(repeat.status).toBe(200);
    expect(repeat.body.data.already_completed).toBe(true);
    expect(repeat.body.data.points).toBe(70);
  });

  it('submits explorer feedback (201) and validates invalid payload (400)', async () => {
    const ok = await request(app)
      .post('/api/v1/explorer/feedback')
      .set('Authorization', `Bearer ${token}`)
      .send({
        message: 'Cần bổ sung thêm phụ đề cho video nghệ nhân gốm Thanh Hà.',
        category: 'content_feedback',
      });
    expect(ok.status).toBe(201);
    expect(ok.body.success).toBe(true);
    expect(ok.body.data.user_id).toBe('user-explorer-1');

    const bad = await request(app)
      .post('/api/v1/explorer/feedback')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Ngắn', category: 'content_feedback' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('Public Modules Integration Tests (/api/v1/villages, /artisans, /glossary, /library)', () => {
  it('GET /villages supports filtering, accent-insensitive Vietnamese search, pagination meta, and hides DRAFT', async () => {
    const allRes = await request(app).get('/api/v1/villages?page=1&limit=1');
    expect(allRes.status).toBe(200);
    expect(allRes.body.data).toHaveLength(1);
    expect(allRes.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });

    const searchRes = await request(app).get('/api/v1/villages?search=gom+thanh+ha');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].slug).toBe('gom-thanh-ha');

    const featuredRes = await request(app).get('/api/v1/villages?featured=true&category=G%E1%BB%91m');
    expect(featuredRes.status).toBe(200);
    expect(featuredRes.body.data).toHaveLength(1);

    const draftSearch = await request(app).get('/api/v1/villages?search=lang+nhap');
    expect(draftSearch.status).toBe(200);
    expect(draftSearch.body.data).toHaveLength(0);
  });

  it('GET /villages/:slug returns detail with only consented craft_steps & artisans, and 404 for DRAFT', async () => {
    const res = await request(app).get('/api/v1/villages/gom-thanh-ha');
    expect(res.status).toBe(200);
    expect(res.body.data.craft_steps.map((s: { id: string }) => s.id)).toEqual(['cs-1']);
    expect(res.body.data.artisans.map((a: { id: string }) => a.id)).toEqual(['art-1']);
    expect(res.body.data.glossary_terms).toHaveLength(1);

    const draftRes = await request(app).get('/api/v1/villages/lang-nhap');
    expect(draftRes.status).toBe(404);
    expect(draftRes.body.error.code).toBe('VILLAGE_NOT_FOUND');
  });

  it('GET /artisans and /artisans/:id block DRAFT and unconsented artisans, and support Vietnamese search', async () => {
    const listRes = await request(app).get('/api/v1/artisans?search=nguyen+van+bay');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].id).toBe('art-1');
    expect(listRes.body.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });

    const detailOk = await request(app).get('/api/v1/artisans/art-1');
    expect(detailOk.status).toBe(200);
    expect(detailOk.body.data.attribution_name).toBe('Nghệ nhân Nguyễn Văn Bảy');

    const noConsent = await request(app).get('/api/v1/artisans/art-no-consent');
    expect(noConsent.status).toBe(404);
    expect(noConsent.body.error.code).toBe('ARTISAN_NOT_FOUND');

    const draftArtisan = await request(app).get('/api/v1/artisans/art-draft');
    expect(draftArtisan.status).toBe(404);
  });

  it('GET /glossary and /library filter out DRAFT/unconsented records and support accent-insensitive search', async () => {
    const glossaryRes = await request(app).get('/api/v1/glossary?search=chuot+ban+xoay');
    expect(glossaryRes.status).toBe(200);
    expect(glossaryRes.body.data).toHaveLength(1);
    expect(glossaryRes.body.data[0].id).toBe('gl-1');
    expect(glossaryRes.body.meta.total).toBe(1);

    const glossaryDraft = await request(app).get('/api/v1/glossary?search=nhap');
    expect(glossaryDraft.status).toBe(200);
    expect(glossaryDraft.body.data).toHaveLength(0);

    const libraryRes = await request(app).get('/api/v1/library?type=Video&search=ban+xoay+go');
    expect(libraryRes.status).toBe(200);
    expect(libraryRes.body.data).toHaveLength(1);
    expect(libraryRes.body.data[0].id).toBe('media-1');

    const libraryBlocked = await request(app).get('/api/v1/library');
    expect(libraryBlocked.status).toBe(200);
    expect(libraryBlocked.body.data.map((m: { id: string }) => m.id)).toEqual(['media-1']);
  });
});

describe('Learning & Quiz Module Integration Tests (/api/v1/learning, /quizzes)', () => {
  let token: string;

  beforeEach(async () => {
    store.users.length = 0;
    store.seq = 1;
    const hash = await bcrypt.hash('Explorer@123', 10);
    store.users.push({
      id: 'user-explorer-1',
      name: 'Nguyễn Minh Anh',
      handle: '@minhanh',
      email: 'explorer@apex-heritage.vn',
      password_hash: hash,
      role: 'explorer',
      avatar_initials: 'NA',
      points: 50,
      completed_lessons: [],
      saved_village_ids: [],
      saved_media_ids: [],
      visited_village_ids: [],
      badges: [
        {
          id: 'ub-1',
          user_id: 'user-explorer-1',
          badge_id: 'badge-thanh-ha',
          village_id: 'v-thanh-ha',
          score: 90,
          earned_at: new Date('2026-01-10T00:00:00Z'),
        },
      ],
    });
    token = signAccessToken({
      sub: 'user-explorer-1',
      email: 'explorer@apex-heritage.vn',
      role: 'explorer',
    });
  });

  it('lists published learning packs, pack by slug, badges, and quizzes without auth', async () => {
    const packs = await request(app).get('/api/v1/learning/packs');
    expect(packs.status).toBe(200);
    expect(packs.body.data.map((p: { id: string }) => p.id)).toEqual(['pack-thanh-ha']);

    const packDetail = await request(app).get('/api/v1/learning/packs/gom-thanh-ha');
    expect(packDetail.status).toBe(200);
    expect(packDetail.body.data.id).toBe('pack-thanh-ha');

    const draftPack = await request(app).get('/api/v1/learning/packs/lang-nhap');
    expect(draftPack.status).toBe(404);

    const badges = await request(app).get('/api/v1/learning/badges');
    expect(badges.status).toBe(200);
    expect(badges.body.data).toHaveLength(2);

    const quizzes = await request(app).get('/api/v1/quizzes?village_id=v-non-nuoc');
    expect(quizzes.status).toBe(200);
    expect(quizzes.body.data).toHaveLength(5);
  });

  it('POST /quizzes/:villageId/submit allows guest submission without unlocking user badges', async () => {
    const res = await request(app)
      .post('/api/v1/quizzes/v-non-nuoc/submit')
      .send({
        answers: {
          'q-nn-1': 0,
          'q-nn-2': 1,
          'q-nn-3': 2,
          'q-nn-4': 1,
          'q-nn-5': 1,
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.score_percent).toBe(100);
    expect(res.body.data.passed).toBe(true);
    expect(res.body.data.newly_unlocked).toBe(false);
    expect(res.body.data.points_awarded).toBe(0);
  });

  it('POST /quizzes/:villageId/submit does not unlock badge or add points when user scores < 80%', async () => {
    const res = await request(app)
      .post('/api/v1/quizzes/v-non-nuoc/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        answers: {
          'q-nn-1': 0,
          'q-nn-2': 1,
          'q-nn-3': 0,
          'q-nn-4': 0,
          'q-nn-5': 0,
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.score_percent).toBe(40);
    expect(res.body.data.passed).toBe(false);
    expect(res.body.data.newly_unlocked).toBe(false);
    expect(res.body.data.points_awarded).toBe(0);
    expect(store.users[0].points).toBe(50);
    expect(store.users[0].badges).toHaveLength(1);
  });

  it('POST /quizzes/:villageId/submit unlocks badge & adds points once (>= 80%) and prevents duplicate on retry', async () => {
    const passingAnswers = {
      'q-nn-1': 0,
      'q-nn-2': 1,
      'q-nn-3': 2,
      'q-nn-4': 1,
      'q-nn-5': 0, // 4/5 = 80%
    };

    const first = await request(app)
      .post('/api/v1/quizzes/v-non-nuoc/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: passingAnswers });

    expect(first.status).toBe(200);
    expect(first.body.data.score_percent).toBe(80);
    expect(first.body.data.passed).toBe(true);
    expect(first.body.data.unlocked_badge_id).toBe('badge-non-nuoc');
    expect(first.body.data.newly_unlocked).toBe(true);
    expect(first.body.data.points_awarded).toBe(40);
    expect(store.users[0].points).toBe(90);
    expect(store.users[0].badges).toHaveLength(2);

    const retry = await request(app)
      .post('/api/v1/quizzes/v-non-nuoc/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: passingAnswers });

    expect(retry.status).toBe(200);
    expect(retry.body.data.passed).toBe(true);
    expect(retry.body.data.newly_unlocked).toBe(false);
    expect(retry.body.data.points_awarded).toBe(0);
    expect(store.users[0].points).toBe(90);
    expect(store.users[0].badges).toHaveLength(2);
  });

  it('POST /explorer/learning-packs/:packId/complete awards +20 points once and prevents duplicate points on repeat', async () => {
    const first = await request(app)
      .post('/api/v1/explorer/learning-packs/pack-thanh-ha/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body.data.already_completed).toBe(false);
    expect(first.body.data.points).toBe(70);

    const second = await request(app)
      .post('/api/v1/explorer/learning-packs/pack-thanh-ha/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(second.status).toBe(200);
    expect(second.body.data.already_completed).toBe(true);
    expect(second.body.data.points).toBe(70);
  });
});

describe('Contributor & Admin CMS Integration Tests (/api/v1/contributor, /admin)', () => {
  let contributorToken: string;
  let adminToken: string;

  beforeEach(() => {
    store.contributions.length = 0;
    store.feedbacks.length = 0;

    contributorToken = signAccessToken({
      sub: 'user-contributor-1',
      email: 'contributor@apex-heritage.vn',
      role: 'contributor',
    });
    adminToken = signAccessToken({
      sub: 'user-admin-1',
      email: 'admin@apex-heritage.vn',
      role: 'admin',
    });
  });

  it('POST /contributor/contributions forces PENDING and consent_verified=false regardless of client payload', async () => {
    const created = await request(app)
      .post('/api/v1/contributor/contributions')
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({
        title: 'Quy trình nung lò bầu Thanh Hà',
        description: 'Ghi hình thực địa quá trình chụm lửa lò bầu truyền thống.',
        village_id: 'v-thanh-ha',
        village_name: 'Làng gốm Thanh Hà',
        type: 'video',
        media_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        attribution_name: 'Nghệ nhân Nguyễn Văn Bảy',
        contributor_role: 'Cộng tác viên',
        source_note: 'Ghi hình tại xưởng gốm Thanh Hà tháng 12/2026',
        consent_verified: true, // client tries to spoof consent_verified
      });

    expect(created.status).toBe(201);
    expect(created.body.success).toBe(true);
    expect(created.body.data.status).toBe('PENDING');
    expect(created.body.data.consent_verified).toBe(false);
    expect(created.body.data.submitted_by_id).toBe('user-contributor-1');

    const mine = await request(app)
      .get('/api/v1/contributor/contributions')
      .set('Authorization', `Bearer ${contributorToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0].id).toBe(created.body.data.id);
  });

  it('Admin RBAC blocks non-admin roles with 403 FORBIDDEN', async () => {
    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${contributorToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('GET /admin/dashboard and /admin/feedback return CMS metrics and feedback inbox', async () => {
    const dash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.villages.total).toBeGreaterThanOrEqual(2);
    expect(dash.body.data.artisans.published).toBeGreaterThanOrEqual(1);

    const fb = await request(app)
      .get('/api/v1/admin/feedback')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(fb.status).toBe(200);
    expect(Array.isArray(fb.body.data)).toBe(true);
  });

  it('POST /admin/artisans/:id/publish blocks 422 ETHICAL_GUARDRAIL_BLOCKED when unconsented and succeeds when valid', async () => {
    const blocked = await request(app)
      .post('/api/v1/admin/artisans/art-no-consent/publish')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blocked.status).toBe(422);
    expect(blocked.body.error.code).toBe('ETHICAL_GUARDRAIL_BLOCKED');

    const published = await request(app)
      .post('/api/v1/admin/artisans/art-draft/publish')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe('PUBLISHED');
  });

  it('PATCH /admin/contributions/:id/moderate blocks 422 without consent and publishes after consent is verified', async () => {
    const created = await request(app)
      .post('/api/v1/contributor/contributions')
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({
        title: 'Ảnh tư liệu bàn xoay cổ',
        description: 'Bộ ảnh chụp bàn xoay gỗ truyền thống tại Thanh Hà.',
        village_id: 'v-thanh-ha',
        village_name: 'Làng gốm Thanh Hà',
        type: 'photo',
        media_url: 'https://example.com/photo.webp',
        attribution_name: 'Nghệ nhân Nguyễn Văn Bảy',
        contributor_role: 'Nghệ nhân',
        source_note: 'Tư liệu gia đình cung cấp',
      });
    const contribId = created.body.data.id;

    const blocked = await request(app)
      .patch(`/api/v1/admin/contributions/${contribId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED' });
    expect(blocked.status).toBe(422);
    expect(blocked.body.error.code).toBe('ETHICAL_GUARDRAIL_BLOCKED');

    const consentRes = await request(app)
      .patch(`/api/v1/admin/contributions/${contribId}/consent`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ consent_verified: true });
    expect(consentRes.status).toBe(200);
    expect(consentRes.body.data.consent_verified).toBe(true);

    const moderated = await request(app)
      .patch(`/api/v1/admin/contributions/${contribId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED', reviewer_note: 'Đủ điều kiện ghi công & đồng thuận.' });
    expect(moderated.status).toBe(200);
    expect(moderated.body.data.status).toBe('PUBLISHED');
  });

  it('Admin CRUD for glossary and quizzes works cleanly', async () => {
    const glossary = await request(app)
      .post('/api/v1/admin/glossary')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        village_id: 'v-thanh-ha',
        term: 'Lò bầu',
        category: 'Công cụ',
        definition: 'Loại lò nung gốm truyền thống hình bầu nằm ngang.',
        example_context: 'Gốm Thanh Hà được nung bằng lò bầu đắp đất.',
      });
    expect(glossary.status).toBe(201);

    const delGlossary = await request(app)
      .delete(`/api/v1/admin/glossary/${glossary.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delGlossary.status).toBe(200);

    const quiz = await request(app)
      .post('/api/v1/admin/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        village_id: 'v-thanh-ha',
        category_label: 'Kỹ thuật',
        question: 'Gốm Thanh Hà truyền thống có tráng men hóa học không?',
        options: ['Có', 'Không, nung mộc tự nhiên', 'Chỉ tráng men xanh', 'Tùy mùa'],
        correct_index: 1,
        explanation: 'Gốm Thanh Hà nổi tiếng với kỹ thuật nung mộc không tráng men.',
      });
    expect(quiz.status).toBe(201);

    const delQuiz = await request(app)
      .delete(`/api/v1/admin/quizzes/${quiz.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delQuiz.status).toBe(200);
  });
});

describe('Upload Signature Module Integration Tests (/api/v1/upload/signature)', () => {
  const explorerToken = signAccessToken({
    sub: 'user-explorer-1',
    email: 'explorer@apex-heritage.vn',
    role: 'explorer',
  });
  const contributorToken = signAccessToken({
    sub: 'user-contributor-1',
    email: 'contributor@apex-heritage.vn',
    role: 'contributor',
  });
  const adminToken = signAccessToken({
    sub: 'user-admin-1',
    email: 'admin@apex-heritage.vn',
    role: 'admin',
  });

  it('requires authentication (401) and blocks explorer role (403)', async () => {
    const unauth = await request(app).post('/api/v1/upload/signature').send({});
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .post('/api/v1/upload/signature')
      .set('Authorization', `Bearer ${explorerToken}`)
      .send({ resource_type: 'image' });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
  });

  it('generates Cloudinary signed upload params for contributor and admin without exposing secret', async () => {
    const imgRes = await request(app)
      .post('/api/v1/upload/signature')
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({ resource_type: 'image', folder: 'contributions', format: 'webp' });

    expect(imgRes.status).toBe(200);
    expect(imgRes.body.success).toBe(true);
    expect(typeof imgRes.body.data.signature).toBe('string');
    expect(imgRes.body.data.signature).toHaveLength(40);
    expect(imgRes.body.data.allowed_formats).toEqual(['jpg', 'png', 'webp']);
    expect(imgRes.body.data.folder).toBe('apex-heritage/contributions');
    expect(imgRes.body.data.api_secret).toBeUndefined();
    expect(imgRes.body.data.CLOUDINARY_API_SECRET).toBeUndefined();

    const vidRes = await request(app)
      .post('/api/v1/admin/upload/signature')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resource_type: 'video', folder: 'artisans', format: 'mp4' });

    expect(vidRes.status).toBe(200);
    expect(vidRes.body.data.allowed_formats).toEqual(['mp4']);
    expect(vidRes.body.data.resource_type).toBe('video');

    const aliasRes = await request(app)
      .post('/api/v1/contributor/upload/signature')
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({ resource_type: 'image', folder: 'contributions' });
    expect(aliasRes.status).toBe(200);
  });

  it('rejects disallowed file formats with 400 VALIDATION_ERROR', async () => {
    const badImage = await request(app)
      .post('/api/v1/upload/signature')
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({ resource_type: 'image', format: 'exe' });
    expect(badImage.status).toBe(400);
    expect(badImage.body.error.code).toBe('VALIDATION_ERROR');

    const badVideo = await request(app)
      .post('/api/v1/upload/signature')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resource_type: 'video', format: 'avi' });
    expect(badVideo.status).toBe(400);
    expect(badVideo.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('streams Vietnamese MP3 narration for published village and caches subsequent requests', async () => {
    const missingRes = await request(app).get(
      '/api/v1/villages/khong-ton-tai/narration'
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('VILLAGE_NOT_FOUND');

    const draftRes = await request(app).get(
      '/api/v1/villages/lang-nhap/narration'
    );
    expect(draftRes.status).toBe(404);

    const firstRes = await request(app).get(
      '/api/v1/villages/gom-thanh-ha/narration'
    );
    expect(firstRes.status).toBe(200);
    expect(firstRes.headers['content-type']).toContain('audio/mpeg');
    expect(firstRes.headers['x-narration-cache']).toBe('MISS');
    expect(firstRes.body.length).toBeGreaterThan(0);

    const secondRes = await request(app).get(
      '/api/v1/villages/gom-thanh-ha/narration'
    );
    expect(secondRes.status).toBe(200);
    expect(secondRes.headers['content-type']).toContain('audio/mpeg');
    expect(secondRes.headers['x-narration-cache']).toBe('HIT');
    expect(Buffer.compare(firstRes.body, secondRes.body)).toBe(0);
  });
});
