import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateItineraryDto } from '../dto/create-itinerary.dto';
import { PrismaService } from '../../../database/prisma.service';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ItinerariesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUser(userId: string) {
    return this.prisma.itinerary.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  findOwnedById(userId: string, id: string) {
    if (!UUID_REGEX.test(id)) {
      return null;
    }

    return this.prisma.itinerary.findFirst({
      where: {
        id,
        userId,
        deletedAt: null,
      },
    });
  }

  createForUser(userId: string, dto: CreateItineraryDto) {
    return this.prisma.itinerary.create({
      data: {
        userId,
        sessionId: dto.sessionId ?? null,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? null,
        region: dto.region ?? null,
        durationDays: dto.durationDays ?? null,
        estimatedBudget:
          dto.estimatedBudget !== undefined ? dto.estimatedBudget : null,
        scheduleData: dto.scheduleData as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async softDeleteForUser(userId: string, id: string) {
    const existing = await this.findOwnedById(userId, id);
    if (!existing) {
      return null;
    }

    return this.prisma.itinerary.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }
}
