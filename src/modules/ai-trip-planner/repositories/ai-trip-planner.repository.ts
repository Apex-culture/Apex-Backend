import { Injectable } from '@nestjs/common';
import { Prisma, Region, VillageStatus } from '@prisma/client';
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

  findRecentItinerariesByUser(userId: string) {
    return this.prisma.itinerary.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        region: true,
        durationDays: true,
        estimatedBudget: true,
        destinationProvinces: true,
        selectedVillageIds: true,
        intercityTransport: true,
        localTransport: true,
        createdAt: true,
      },
    });
  }

  createPlannedItinerary(data: {
    userId: string;
    title: string;
    description?: string | null;
    region?: Region | null;
    durationDays?: number | null;
    estimatedBudget?: number | null;
    departureAddress?: string | null;
    departureLat?: number | null;
    departureLng?: number | null;
    destinationProvinces?: string[];
    selectedVillageIds?: string[];
    intercityTransport?: string | null;
    localTransport?: string | null;
    participantsCount?: number | null;
    budgetStrategy?: string | null;
    aiAnalysis?: string | null;
    scheduleData: Prisma.InputJsonValue;
  }) {
    return this.prisma.itinerary.create({
      data: {
        userId: data.userId,
        title: data.title,
        description: data.description ?? null,
        region: data.region ?? null,
        durationDays: data.durationDays ?? null,
        estimatedBudget: data.estimatedBudget ?? null,
        departureAddress: data.departureAddress ?? null,
        departureLat: data.departureLat ?? null,
        departureLng: data.departureLng ?? null,
        destinationProvinces: data.destinationProvinces ?? [],
        selectedVillageIds: data.selectedVillageIds ?? [],
        intercityTransport: data.intercityTransport ?? null,
        localTransport: data.localTransport ?? null,
        participantsCount: data.participantsCount ?? null,
        budgetStrategy: data.budgetStrategy ?? null,
        aiAnalysis: data.aiAnalysis ?? null,
        status: 'PLANNED',
        scheduleData: data.scheduleData,
      },
    });
  }
}
