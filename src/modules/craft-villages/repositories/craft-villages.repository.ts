import { Injectable } from '@nestjs/common';
import { Prisma, VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { QueryCraftVillagesDto } from '../dto/query-craft-villages.dto';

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
}
