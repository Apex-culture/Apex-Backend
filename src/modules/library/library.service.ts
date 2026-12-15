import { prisma } from '../../lib/prisma';
import { matchesVietnameseQuery } from '../../shared/utils/vietnameseSearch';

export const libraryService = {
  async listGlossary(filters: { villageId?: string; category?: string; search?: string }) {
    const rows = await prisma.glossaryTerm.findMany({
      where: {
        ...(filters.villageId ? { village_id: filters.villageId } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      },
      orderBy: { term: 'asc' },
    });
    if (!filters.search) return rows;
    return rows.filter((t) =>
      matchesVietnameseQuery(filters.search!, t.term, t.definition, t.example_context)
    );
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
  }) {
    const rows = await prisma.libraryMediaItem.findMany({
      where: {
        ...(filters.villageId ? { village_id: filters.villageId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.topic ? { topic: filters.topic } : {}),
      },
      orderBy: { created_at: 'desc' },
    });
    if (!filters.search) return rows;
    return rows.filter((item) =>
      matchesVietnameseQuery(
        filters.search!,
        item.title,
        item.subtitle,
        item.village_name,
        item.attribution_name,
        item.summary
      )
    );
  },
};
