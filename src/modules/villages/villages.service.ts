import { prisma } from '../../lib/prisma';
import { isPubliclyVisibleArtisan } from '../../shared/guards/publishGuard';
import { paginateItems } from '../../shared/utils/apiResponse';
import { matchesVietnameseQuery } from '../../shared/utils/vietnameseSearch';

export const villagesService = {
  async listPublic(filters: {
    region?: string;
    category?: string;
    featured?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const rows = await prisma.village.findMany({
      where: {
        status: 'PUBLISHED',
        ...(filters.region ? { region: filters.region } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.featured !== undefined ? { featured: filters.featured } : {}),
      },
      include: {
        craft_steps: {
          where: { consent_verified: true },
          orderBy: { step_order: 'asc' },
        },
      },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
    });

    const filtered = filters.search
      ? rows.filter((v) =>
          matchesVietnameseQuery(
            filters.search!,
            v.name,
            v.province,
            v.district,
            v.region,
            v.category,
            v.short_description
          )
        )
      : rows;

    return paginateItems(filtered, filters.page ?? 1, filters.limit ?? 20);
  },

  async getPublicBySlug(slug: string) {
    const village = await prisma.village.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        craft_steps: {
          where: { consent_verified: true },
          orderBy: { step_order: 'asc' },
        },
        artisans: {
          where: { status: 'PUBLISHED', consent_verified: true },
          orderBy: { years_of_craft: 'desc' },
        },
        glossary_terms: { orderBy: { term: 'asc' } },
      },
    });
    if (!village) return null;
    return {
      ...village,
      artisans: village.artisans.filter(isPubliclyVisibleArtisan),
    };
  },

  async listAllAdmin() {
    return prisma.village.findMany({
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
      orderBy: { created_at: 'desc' },
    });
  },

  async createAdmin(payload: any) {
    const { craft_steps, ...villageData } = payload;
    return prisma.village.create({
      data: {
        ...villageData,
        ...(Array.isArray(craft_steps) && craft_steps.length > 0
          ? { craft_steps: { create: craft_steps } }
          : {}),
      },
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
    });
  },

  async updateAdmin(id: string, payload: any) {
    const { craft_steps: _ignored, ...updateData } = payload;
    return prisma.village.update({
      where: { id },
      data: updateData,
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
    });
  },

  async deleteAdmin(id: string) {
    await prisma.village.delete({ where: { id } });
    return { deleted: true, id };
  },
};
