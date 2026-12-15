import { prisma } from '../../lib/prisma';
import { canPublishContribution } from '../../shared/guards/publishGuard';

export const contributionsService = {
  async listByUser(userId: string) {
    return prisma.contributionSubmission.findMany({
      where: { submitted_by_id: userId },
      orderBy: { submitted_at: 'desc' },
    });
  },

  async create(payload: any, userId: string | null) {
    const village = await prisma.village.findUnique({
      where: { id: payload.village_id },
      select: { id: true, name: true },
    });
    if (!village) return { villageNotFound: true as const };

    const created = await prisma.contributionSubmission.create({
      data: {
        ...payload,
        village_name: payload.village_name || village.name,
        status: 'PENDING',
        submitted_by_id: userId,
      },
    });
    return { villageNotFound: false as const, data: created };
  },

  async listAllAdmin(status?: string) {
    return prisma.contributionSubmission.findMany({
      where: status
        ? {
            status: status as
              | 'PENDING'
              | 'APPROVED'
              | 'REVISION_REQUESTED'
              | 'REJECTED'
              | 'PUBLISHED',
          }
        : undefined,
      orderBy: { submitted_at: 'desc' },
    });
  },

  async toggleConsentAdmin(id: string, consentVerified: boolean) {
    return prisma.contributionSubmission.update({
      where: { id },
      data: { consent_verified: consentVerified },
    });
  },

  async moderateAdmin(
    id: string,
    status: 'PENDING' | 'APPROVED' | 'REVISION_REQUESTED' | 'REJECTED' | 'PUBLISHED',
    reviewerNote?: string
  ) {
    const target = await prisma.contributionSubmission.findUnique({ where: { id } });
    if (!target) return { notFound: true as const };

    if (status === 'PUBLISHED' || status === 'APPROVED') {
      const guard = canPublishContribution(target);
      if (!guard.allowed) return { blocked: true as const, reasons: guard.reasons };
    }

    const updated = await prisma.contributionSubmission.update({
      where: { id },
      data: {
        status,
        reviewer_note: reviewerNote ?? target.reviewer_note,
      },
    });
    return { blocked: false as const, data: updated };
  },
};
