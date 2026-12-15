import { prisma } from '../../lib/prisma';
import { evaluateQuizAnswers } from '../../shared/utils/quizScoring';

export const learningService = {
  async listPacks() {
    return prisma.learningPack.findMany({ orderBy: { village_name: 'asc' } });
  },

  async getPackBySlug(slug: string) {
    return prisma.learningPack.findFirst({ where: { village_slug: slug } });
  },

  async listBadges() {
    return prisma.heritageBadge.findMany({ orderBy: { points: 'desc' } });
  },

  async listQuizQuestions(villageId?: string) {
    return prisma.quizQuestion.findMany({
      where: villageId ? { village_id: villageId } : undefined,
      orderBy: { created_at: 'asc' },
    });
  },

  async submitQuiz(
    villageId: string,
    answers: Record<string, number>,
    userId?: string
  ) {
    const questions = await prisma.quizQuestion.findMany({
      where: { village_id: villageId },
      orderBy: { created_at: 'asc' },
    });
    if (questions.length === 0) return null;

    const badge = await prisma.heritageBadge.findFirst({
      where: { village_id: villageId },
    });

    const summary = evaluateQuizAnswers(villageId, questions, answers, badge?.id);

    if (userId && summary.passed && badge) {
      const existingBadge = await prisma.userBadge.findUnique({
        where: { user_id_badge_id: { user_id: userId, badge_id: badge.id } },
      });
      if (!existingBadge) {
        await prisma.$transaction([
          prisma.userBadge.create({
            data: {
              user_id: userId,
              badge_id: badge.id,
              village_id: villageId,
              score: summary.score_percent,
            },
          }),
          prisma.user.update({
            where: { id: userId },
            data: { points: { increment: badge.points } },
          }),
        ]);
      }
    }

    return summary;
  },

  async createQuizQuestion(payload: any) {
    return prisma.quizQuestion.create({ data: payload });
  },

  async deleteQuizQuestion(id: string) {
    await prisma.quizQuestion.delete({ where: { id } });
    return { deleted: true, id };
  },
};
