import { prisma } from '../../lib/prisma';

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
}

export const explorerService = {
  async getSaved(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const savedVillageIds = toStringArray(user.saved_village_ids);
    const savedMediaIds = toStringArray(user.saved_media_ids);

    const [villages, media] = await Promise.all([
      prisma.village.findMany({
        where: { id: { in: savedVillageIds }, status: 'PUBLISHED' },
      }),
      prisma.libraryMediaItem.findMany({
        where: { id: { in: savedMediaIds } },
      }),
    ]);

    return { saved_village_ids: savedVillageIds, saved_media_ids: savedMediaIds, villages, media };
  },

  async toggleSaveVillage(userId: string, villageId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;

    const current = toStringArray(user.saved_village_ids);
    const exists = current.includes(villageId);
    const updatedIds = exists
      ? current.filter((id) => id !== villageId)
      : [...current, villageId];

    await prisma.user.update({
      where: { id: userId },
      data: { saved_village_ids: updatedIds },
    });
    return { saved: !exists, saved_village_ids: updatedIds };
  },

  async toggleSaveMedia(userId: string, mediaId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;

    const current = toStringArray(user.saved_media_ids);
    const exists = current.includes(mediaId);
    const updatedIds = exists
      ? current.filter((id) => id !== mediaId)
      : [...current, mediaId];

    await prisma.user.update({
      where: { id: userId },
      data: { saved_media_ids: updatedIds },
    });
    return { saved: !exists, saved_media_ids: updatedIds };
  },

  async getHistory(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const visitedIds = toStringArray(user.visited_village_ids);
    const villages = await prisma.village.findMany({
      where: { id: { in: visitedIds }, status: 'PUBLISHED' },
    });
    return { visited_village_ids: visitedIds, villages };
  },

  async recordVillageVisit(userId: string, villageId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const current = toStringArray(user.visited_village_ids);
    const updatedIds = current.includes(villageId)
      ? [villageId, ...current.filter((id) => id !== villageId)]
      : [villageId, ...current];

    await prisma.user.update({
      where: { id: userId },
      data: { visited_village_ids: updatedIds },
    });
    return { visited_village_ids: updatedIds };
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

    const unlockedIds = user.badges.map((b) => b.badge_id);
    const progressPercent =
      allBadges.length > 0 ? Math.round((unlockedIds.length / allBadges.length) * 100) : 0;

    return {
      points: user.points,
      unlocked_count: unlockedIds.length,
      total_badges: allBadges.length,
      progress_percent: progressPercent,
      unlocked_badge_ids: unlockedIds,
      badges: allBadges.map((badge) => ({
        ...badge,
        unlocked: unlockedIds.includes(badge.id),
      })),
    };
  },

  async completeLearningPack(userId: string, packId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;

    const current = toStringArray(user.completed_lessons);
    if (current.includes(packId)) {
      return { already_completed: true, points: user.points, completed_lessons: current };
    }

    const updatedLessons = [...current, packId];
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { completed_lessons: updatedLessons, points: { increment: 20 } },
    });
    return {
      already_completed: false,
      points: updatedUser.points,
      completed_lessons: updatedLessons,
    };
  },
};
