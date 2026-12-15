import { prisma } from '../../lib/prisma';

export const adminService = {
  async getDashboardMetrics() {
    const [
      totalVillages,
      publishedVillages,
      totalArtisans,
      publishedArtisans,
      pendingContributions,
      totalGlossary,
      totalQuizzes,
      openFeedbacks,
    ] = await Promise.all([
      prisma.village.count(),
      prisma.village.count({ where: { status: 'PUBLISHED' } }),
      prisma.artisan.count(),
      prisma.artisan.count({ where: { status: 'PUBLISHED', consent_verified: true } }),
      prisma.contributionSubmission.count({ where: { status: 'PENDING' } }),
      prisma.glossaryTerm.count(),
      prisma.quizQuestion.count(),
      prisma.supportFeedback.count({ where: { status: 'OPEN' } }),
    ]);

    return {
      villages: { total: totalVillages, published: publishedVillages },
      artisans: { total: totalArtisans, published: publishedArtisans },
      contributions: { pending: pendingContributions },
      glossary: { total: totalGlossary },
      quizzes: { total: totalQuizzes },
      support: { open_feedbacks: openFeedbacks },
    };
  },
};
