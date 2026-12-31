import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { CreateItineraryDto } from '../dto/create-itinerary.dto';

@Injectable()
export class ItinerariesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUser(userId: string) {
    return this.prisma.itinerary.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  create(userId: string, dto: CreateItineraryDto) {
    return this.prisma.itinerary.create({
      data: {
        userId,
        sessionId: dto.sessionId ?? null,
        title: dto.title,
        description: dto.description ?? null,
        region: dto.region ?? null,
        durationDays: dto.durationDays ?? null,
        estimatedBudget: dto.estimatedBudget ?? null,
        scheduleData: dto.scheduleData as Prisma.InputJsonValue,
        status: 'PLANNED',
      },
    });
  }

  updateById(id: string, dto: CreateItineraryDto) {
    return this.prisma.itinerary.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description ?? null,
        region: dto.region ?? null,
        durationDays: dto.durationDays ?? null,
        estimatedBudget: dto.estimatedBudget ?? null,
        scheduleData: dto.scheduleData as Prisma.InputJsonValue,
      },
    });
  }

  findByIdAndUser(id: string, userId: string) {
    return this.prisma.itinerary.findFirst({
      where: { id, userId, deletedAt: null },
    });
  }

  findPublicById(id: string) {
    return this.prisma.itinerary.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        title: true,
        description: true,
        region: true,
        durationDays: true,
        estimatedBudget: true,
        scheduleData: true,
        createdAt: true,
      },
    });
  }

  softDelete(id: string) {
    return this.prisma.itinerary.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
