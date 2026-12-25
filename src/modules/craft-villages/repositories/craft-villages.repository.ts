import { Injectable } from '@nestjs/common';
import { VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CraftVillagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.craftVillage.findMany({
      where: { deletedAt: null },
      include: { craftType: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async findPublicByIdOrSlug(idOrSlug: string, userId?: string) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        idOrSlug,
      );
    const village = await this.prisma.craftVillage.findFirst({
      where: {
        ...(isUuid
          ? { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }
          : { slug: idOrSlug }),
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      include: {
        craftType: true,
        ...(userId
          ? {
              savedByUsers: {
                where: { userId },
                select: { id: true },
              },
            }
          : {}),
      },
    });
    if (!village) return null;

    const { savedByUsers, ...publicVillage } = village;
    return {
      ...publicVillage,
      is_bookmarked: Boolean(savedByUsers?.length),
    };
  }
}
