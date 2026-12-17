import { prisma } from '../../lib/prisma';
import { evaluateQuizAnswers } from '../../shared/utils/quizScoring';

export const learningService = {
  async listPacks() {
    return prisma.learningPack.findMany({
      where: { village: { status: 'PUBLISHED' } },
      orderBy: { village_name: 'asc' },
    });
  },

  async getPackBySlug(slug: string) {
    return prisma.learningPack.findFirst({
      where: { village_slug: slug, village: { status: 'PUBLISHED' } },
    });
  },

  async listBadges() {
    return prisma.heritageBadge.findMany({
      where: { village: { status: 'PUBLISHED' } },
      orderBy: { points: 'desc' },
    });
  },

  async listQuizQuestions(villageId?: string) {
    return prisma.quizQuestion.findMany({
      where: {
        village: { status: 'PUBLISHED' },
        ...(villageId ? { village_id: villageId } : {}),
      },
      orderBy: { created_at: 'asc' },
    });
  },

  async submitQuiz(
    villageId: string,
    answers: Record<string, number>,
    userId?: string
  ) {
    const questions = await prisma.quizQuestion.findMany({
      where: { village_id: villageId, village: { status: 'PUBLISHED' } },
      orderBy: { created_at: 'asc' },
    });
    if (questions.length === 0) return null;

    const badge = await prisma.heritageBadge.findFirst({
      where: { village_id: villageId },
    });

    const summary = evaluateQuizAnswers(villageId, questions, answers, badge?.id);

    let newlyUnlocked = false;
    let pointsAwarded = 0;

    if (userId && summary.passed && badge) {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { id: true },
        });
        if (!user) return;

        const existingBadge = await tx.userBadge.findUnique({
          where: { user_id_badge_id: { user_id: userId, badge_id: badge.id } },
        });
        if (existingBadge) return;

        await tx.userBadge.create({
          data: {
            user_id: userId,
            badge_id: badge.id,
            village_id: villageId,
            score: summary.score_percent,
          },
        });
        await tx.user.update({
          where: { id: userId },
          data: { points: { increment: badge.points } },
        });
        newlyUnlocked = true;
        pointsAwarded = badge.points;
      });
    }

    return {
      ...summary,
      newly_unlocked: newlyUnlocked,
      points_awarded: pointsAwarded,
    };
  },

  async createQuizQuestion(payload: any) {
    return prisma.quizQuestion.create({ data: payload });
  },

  async deleteQuizQuestion(id: string) {
    await prisma.quizQuestion.delete({ where: { id } });
    return { deleted: true, id };
  },
};
