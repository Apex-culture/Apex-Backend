import { Injectable } from '@nestjs/common';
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
}
