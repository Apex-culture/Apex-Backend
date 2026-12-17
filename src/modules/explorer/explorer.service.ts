import { prisma } from '../../lib/prisma';

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
}

function sortByIdOrder<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const orderMap = new Map(ids.map((id, index) => [id, index]));
  return [...items].sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
}

export type ExplorerErrorResult =
  | { error: 'USER_NOT_FOUND' }
  | { error: 'VILLAGE_NOT_FOUND' }
  | { error: 'MEDIA_NOT_FOUND' }
  | { error: 'LEARNING_PACK_NOT_FOUND' };

export const explorerService = {
  async getSaved(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const savedVillageIds = toStringArray(user.saved_village_ids);
    const savedMediaIds = toStringArray(user.saved_media_ids);

    const [villages, media] = await Promise.all([
      savedVillageIds.length > 0
        ? prisma.village.findMany({
            where: { id: { in: savedVillageIds }, status: 'PUBLISHED' },
          })
        : Promise.resolve([]),
      savedMediaIds.length > 0
        ? prisma.libraryMediaItem.findMany({
            where: { id: { in: savedMediaIds } },
          })
        : Promise.resolve([]),
    ]);

    return {
      saved_village_ids: savedVillageIds,
      saved_media_ids: savedMediaIds,
      villages: sortByIdOrder(villages, savedVillageIds),
      media: sortByIdOrder(media, savedMediaIds),
    };
  },

  async toggleSaveVillage(userId: string, villageId: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) return { error: 'USER_NOT_FOUND' as const };

      const current = toStringArray(user.saved_village_ids);
      const exists = current.includes(villageId);

      if (!exists) {
        const village = await tx.village.findFirst({
          where: { id: villageId, status: 'PUBLISHED' },
          select: { id: true },
        });
        if (!village) return { error: 'VILLAGE_NOT_FOUND' as const };
      }

      const updatedIds = exists
        ? current.filter((id) => id !== villageId)
        : [...current, villageId];

      await tx.user.update({
        where: { id: userId },
        data: { saved_village_ids: updatedIds },
      });
      return { saved: !exists, saved_village_ids: updatedIds };
    });
  },

  async toggleSaveMedia(userId: string, mediaId: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) return { error: 'USER_NOT_FOUND' as const };

      const current = toStringArray(user.saved_media_ids);
      const exists = current.includes(mediaId);

      if (!exists) {
        const mediaItem = await tx.libraryMediaItem.findUnique({
          where: { id: mediaId },
          select: { id: true },
        });
        if (!mediaItem) return { error: 'MEDIA_NOT_FOUND' as const };
      }

      const updatedIds = exists
        ? current.filter((id) => id !== mediaId)
        : [...current, mediaId];

      await tx.user.update({
        where: { id: userId },
        data: { saved_media_ids: updatedIds },
      });
      return { saved: !exists, saved_media_ids: updatedIds };
    });
  },

  async getHistory(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const visitedIds = toStringArray(user.visited_village_ids);
    const villages =
      visitedIds.length > 0
        ? await prisma.village.findMany({
            where: { id: { in: visitedIds }, status: 'PUBLISHED' },
          })
        : [];
    return {
      visited_village_ids: visitedIds,
      villages: sortByIdOrder(villages, visitedIds),
    };
  },

  async recordVillageVisit(userId: string, villageId: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) return { error: 'USER_NOT_FOUND' as const };

      const village = await tx.village.findFirst({
        where: { id: villageId, status: 'PUBLISHED' },
        select: { id: true },
      });
      if (!village) return { error: 'VILLAGE_NOT_FOUND' as const };

      const current = toStringArray(user.visited_village_ids);
      const updatedIds = current.includes(villageId)
        ? [villageId, ...current.filter((id) => id !== villageId)]
        : [villageId, ...current];

      await tx.user.update({
        where: { id: userId },
        data: { visited_village_ids: updatedIds },
      });
      return { visited_village_ids: updatedIds };
    });
  },

  async getAchievements(userId: string) {
    const [user, allBadges] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: { badges: true },
      }),
      prisma.heritageBadge.findMany({ orderBy: { points: 'desc' } }),
    ]);
    if (!user) return null;

    const userBadgeMap = new Map(user.badges.map((b) => [b.badge_id, b]));
    const unlockedIds = user.badges.map((b) => b.badge_id);
    const progressPercent =
      allBadges.length > 0 ? Math.round((unlockedIds.length / allBadges.length) * 100) : 0;

    return {
      points: user.points,
      unlocked_count: unlockedIds.length,
      total_badges: allBadges.length,
      progress_percent: progressPercent,
      unlocked_badge_ids: unlockedIds,
      badges: allBadges.map((badge) => {
        const earned = userBadgeMap.get(badge.id);
        return {
          ...badge,
          unlocked: Boolean(earned),
          score: earned?.score ?? null,
          earned_at: earned?.earned_at ?? null,
        };
      }),
    };
  },

  async completeLearningPack(userId: string, packId: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) return { error: 'USER_NOT_FOUND' as const };

      const pack = await tx.learningPack.findUnique({
        where: { id: packId },
        select: { id: true },
      });
      if (!pack) return { error: 'LEARNING_PACK_NOT_FOUND' as const };

      const current = toStringArray(user.completed_lessons);
      if (current.includes(packId)) {
        return { already_completed: true, points: user.points, completed_lessons: current };
      }

      const updatedLessons = [...current, packId];
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { completed_lessons: updatedLessons, points: { increment: 20 } },
      });
      return {
        already_completed: false,
        points: updatedUser.points,
        completed_lessons: updatedLessons,
      };
    });
  },
};
