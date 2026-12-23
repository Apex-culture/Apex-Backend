import { Injectable } from '@nestjs/common';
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
}
