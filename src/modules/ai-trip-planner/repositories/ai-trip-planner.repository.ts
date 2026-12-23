import { Injectable } from '@nestjs/common';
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
}
