import { prisma } from '../../lib/prisma';
import { paginateItems } from '../../shared/utils/apiResponse';
import { matchesVietnameseQuery } from '../../shared/utils/vietnameseSearch';

export const libraryService = {
  async listGlossary(filters: {
    villageId?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const rows = await prisma.glossaryTerm.findMany({
      where: {
        village: { status: 'PUBLISHED' },
        ...(filters.villageId ? { village_id: filters.villageId } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      },
      orderBy: { term: 'asc' },
    });
    const filtered = filters.search
      ? rows.filter((t) =>
          matchesVietnameseQuery(filters.search!, t.term, t.definition, t.example_context)
        )
      : rows;
    return paginateItems(filtered, filters.page ?? 1, filters.limit ?? 20);
  },

  async createGlossary(payload: any) {
    return prisma.glossaryTerm.create({ data: payload });
  },

  async deleteGlossary(id: string) {
    await prisma.glossaryTerm.delete({ where: { id } });
    return { deleted: true, id };
  },

  async listMedia(filters: {
    villageId?: string;
    type?: string;
    topic?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const rows = await prisma.libraryMediaItem.findMany({
      where: {
        village: { status: 'PUBLISHED' },
        OR: [
          { artisan_id: null },
          { artisan: { status: 'PUBLISHED', consent_verified: true } },
        ],
        ...(filters.villageId ? { village_id: filters.villageId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.topic ? { topic: filters.topic } : {}),
      },
      orderBy: { created_at: 'desc' },
    });
    const filtered = filters.search
      ? rows.filter((item) =>
          matchesVietnameseQuery(
            filters.search!,
            item.title,
            item.subtitle,
            item.village_name,
            item.attribution_name,
            item.summary
          )
        )
      : rows;
    return paginateItems(filtered, filters.page ?? 1, filters.limit ?? 20);
  },
};
