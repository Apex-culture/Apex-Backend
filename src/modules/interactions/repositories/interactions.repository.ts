import { Injectable } from '@nestjs/common';
import { VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class InteractionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  getUserSavedVillages(userId: string) {
    return this.prisma.savedVillage.findMany({
      where: { userId },
      include: { village: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleSavedVillage(userId: string, villageId: string) {
    const village = await this.prisma.craftVillage.findFirst({
      where: {
        id: villageId,
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!village) {
      return null;
    }

    const existing = await this.prisma.savedVillage.findUnique({
      where: {
        villageId_userId: { villageId, userId },
      },
      select: { id: true },
    });

    if (existing) {
      await this.prisma.savedVillage.delete({ where: { id: existing.id } });
      return { villageId, isSaved: false };
    }

    await this.prisma.savedVillage.create({
      data: { userId, villageId },
    });
    return { villageId, isSaved: true };
  }
}
