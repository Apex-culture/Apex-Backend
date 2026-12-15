import { prisma } from '../../lib/prisma';
import {
  canPublishArtisan,
  isPubliclyVisibleArtisan,
} from '../../shared/guards/publishGuard';
import { matchesVietnameseQuery } from '../../shared/utils/vietnameseSearch';

export const artisansService = {
  async listPublic(filters: { villageId?: string; search?: string }) {
    const rows = await prisma.artisan.findMany({
      where: {
        status: 'PUBLISHED',
        consent_verified: true,
        ...(filters.villageId ? { village_id: filters.villageId } : {}),
      },
      orderBy: { years_of_craft: 'desc' },
    });

    const visible = rows.filter(isPubliclyVisibleArtisan);
    if (!filters.search) return visible;
    return visible.filter((a) =>
      matchesVietnameseQuery(
        filters.search!,
        a.attribution_name,
        a.village_name,
        a.honorific_title,
        a.story_title
      )
    );
  },

  async getPublicById(id: string) {
    const artisan = await prisma.artisan.findFirst({
      where: { id, status: 'PUBLISHED', consent_verified: true },
      include: {
        village: {
          select: { id: true, slug: true, name: true, province: true, region: true },
        },
      },
    });
    return artisan && isPubliclyVisibleArtisan(artisan) ? artisan : null;
  },

  async listAllAdmin() {
    return prisma.artisan.findMany({ orderBy: { created_at: 'desc' } });
  },

  async createAdmin(payload: any) {
    if (payload.status === 'PUBLISHED') {
      const guard = canPublishArtisan(payload);
      if (!guard.allowed) return { blocked: true as const, reasons: guard.reasons };
    }
    const created = await prisma.artisan.create({
      data: {
        ...payload,
        consent_signed_date:
          payload.status === 'PUBLISHED'
            ? payload.consent_signed_date || new Date().toISOString().slice(0, 10)
            : payload.consent_signed_date,
      },
    });
    return { blocked: false as const, data: created };
  },

  async updateAdmin(id: string, payload: any) {
    const existing = await prisma.artisan.findUnique({ where: { id } });
    if (!existing) return { notFound: true as const };

    const merged = { ...existing, ...payload };
    if (merged.status === 'PUBLISHED') {
      const guard = canPublishArtisan(merged);
      if (!guard.allowed) return { blocked: true as const, reasons: guard.reasons };
    }

    const updated = await prisma.artisan.update({ where: { id }, data: payload });
    return { blocked: false as const, data: updated };
  },

  async publishAdmin(id: string) {
    const target = await prisma.artisan.findUnique({ where: { id } });
    if (!target) return { notFound: true as const };

    const guard = canPublishArtisan(target);
    if (!guard.allowed) return { blocked: true as const, reasons: guard.reasons };

    const published = await prisma.artisan.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        consent_signed_date:
          target.consent_signed_date || new Date().toISOString().slice(0, 10),
      },
    });
    return { blocked: false as const, data: published };
  },
};
