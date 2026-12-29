import { Injectable } from '@nestjs/common';
import { VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AiTripPlannerRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSessionsByUser(userId: string) {
    return this.prisma.chatSession.findMany({
      where: { userId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });
  }

  findActiveVillagesForChat() {
    return this.prisma.craftVillage.findMany({
      where: {
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      include: {
        craftType: {
          select: { id: true, name: true, slug: true },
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
          },
        },
      },
      orderBy: [{ isVerified: 'desc' }, { viewCount: 'desc' }],
    });
  }
}
