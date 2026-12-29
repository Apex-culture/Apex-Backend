import { Injectable } from '@nestjs/common';
import { Prisma, VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { QueryCraftVillagesDto } from '../dto/query-craft-villages.dto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class CraftVillagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query?: QueryCraftVillagesDto) {
    const trimmedSearch = query?.search?.trim();
    const where: Prisma.CraftVillageWhereInput = {
      deletedAt: null,
      status: VillageStatus.ACTIVE,
      ...(query?.region ? { region: query.region } : {}),
      ...(query?.craftTypeId ? { craftTypeId: query.craftTypeId } : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { name: { contains: trimmedSearch, mode: 'insensitive' } },
              { province: { contains: trimmedSearch, mode: 'insensitive' } },
              { address: { contains: trimmedSearch, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.craftVillage.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        address: true,
        province: true,
        region: true,
        latitude: true,
        longitude: true,
        openingHours: true,
        estimatedCost: true,
        visitDurationMinutes: true,
        thumbnailUrl: true,
        coverImageUrl: true,
        isVerified: true,
        viewCount: true,
        status: true,
        craftType: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: [{ isVerified: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });
  }

  async findActiveBySlugOrId(slugOrId: string, userId?: string) {
    const isUuid = UUID_REGEX.test(slugOrId);
    const village = await this.prisma.craftVillage.findFirst({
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
    const isBookmarked = Boolean(savedByUsers?.length);
    return {
      ...publicVillage,
      is_bookmarked: isBookmarked,
      isBookmarked,
    };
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
