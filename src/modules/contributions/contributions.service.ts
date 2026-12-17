import { prisma } from '../../lib/prisma';
import { canPublishContribution } from '../../shared/guards/publishGuard';

export const contributionsService = {
  async listByUser(userId: string) {
    return prisma.contributionSubmission.findMany({
      where: { submitted_by_id: userId },
      orderBy: { submitted_at: 'desc' },
    });
  },

  async create(
    payload: {
      title: string;
      description: string;
      village_id: string;
      village_name: string;
      type: 'video' | 'photo' | 'interview';
      media_url: string;
      attribution_name: string;
      contributor_role: string;
      source_note: string;
    },
    userId: string | null
  ) {
    const village = await prisma.village.findUnique({
      where: { id: payload.village_id },
      select: { id: true, name: true },
    });
    if (!village) return { villageNotFound: true as const };

    const created = await prisma.contributionSubmission.create({
      data: {
        title: payload.title,
        description: payload.description,
        village_id: payload.village_id,
        village_name: payload.village_name || village.name,
        type: payload.type,
        media_url: payload.media_url,
        attribution_name: payload.attribution_name,
        contributor_role: payload.contributor_role,
        source_note: payload.source_note,
        consent_verified: false,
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
    const target = await prisma.contributionSubmission.findUnique({ where: { id } });
    if (!target) return { notFound: true as const };
    const updated = await prisma.contributionSubmission.update({
      where: { id },
      data: { consent_verified: consentVerified },
    });
    return { notFound: false as const, data: updated };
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
