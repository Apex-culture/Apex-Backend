import { Injectable } from '@nestjs/common';
import { VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class CraftVillagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.craftVillage.findMany({
      where: {
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      include: { craftType: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  findActiveBySlugOrId(slugOrId: string) {
    const isUuid = UUID_REGEX.test(slugOrId);

    return this.prisma.craftVillage.findFirst({
      where: {
        ...(isUuid ? { id: slugOrId } : { slug: slugOrId }),
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      include: {
        craftType: {
          select: { id: true, name: true, slug: true, iconUrl: true },
        },
        experiences: {
          where: { isActive: true, deletedAt: null },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            title: true,
            description: true,
            durationMinutes: true,
            estimatedCost: true,
            imageUrl: true,
          },
        },
      },
    });
  }

  async incrementViewCount(id: string) {
    if (!UUID_REGEX.test(id)) {
      return null;
    }

    const existing = await this.prisma.craftVillage.findFirst({
      where: {
        id,
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!existing) {
      return null;
    }

    return this.prisma.craftVillage.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
      select: { id: true, viewCount: true },
    });
  }
}
