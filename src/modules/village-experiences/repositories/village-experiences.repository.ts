import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class VillageExperiencesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.villageExperience.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}
