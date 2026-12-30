import { NotFoundException } from '@nestjs/common';
import { Region } from '@prisma/client';
import { ItinerariesService } from './itineraries.service';
import { ItinerariesRepository } from '../repositories/itineraries.repository';
import { PrismaService } from '../../../database/prisma.service';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const ITIN_ID = '22222222-2222-4222-8222-222222222222';

describe('ItinerariesService & Repository (AV-22)', () => {
  let service: ItinerariesService;
  let repository: ItinerariesRepository;
  let prisma: {
    itinerary: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      itinerary: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    repository = new ItinerariesRepository(prisma as unknown as PrismaService);
    service = new ItinerariesService(repository);
  });

  it('creates an itinerary scoped to current userId from JWT', async () => {
    const mockSaved = { id: ITIN_ID, userId: USER_ID, title: 'Lịch trình gốm' };
    prisma.itinerary.create.mockResolvedValue(mockSaved);

    const result = await service.create(USER_ID, {
      title: '  Lịch trình gốm  ',
      region: Region.CENTRAL,
      durationDays: 1,
      estimatedBudget: 400000,
      scheduleData: [
        {
          period: 'morning',
          label: 'Buổi sáng',
          timeRange: '08:30 – 11:30',
          activity: 'Tham quan Làng gốm Thanh Hà',
          villageSlug: 'lang-gom-thanh-ha',
        },
      ],
    });

    expect(prisma.itinerary.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: USER_ID,
          title: 'Lịch trình gốm',
          region: Region.CENTRAL,
        }),
      }),
    );
    expect(result).toEqual(mockSaved);
  });

  it('returns only non-deleted itineraries of the authenticated user', async () => {
    prisma.itinerary.findMany.mockResolvedValue([{ id: ITIN_ID }]);

    const result = await service.findMyItineraries(USER_ID);

    expect(prisma.itinerary.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    expect(result).toHaveLength(1);
  });

  it('throws NotFoundException when accessing another user itinerary or invalid UUID', async () => {
    prisma.itinerary.findFirst.mockResolvedValue(null);

    await expect(service.findOneOwned(USER_ID, ITIN_ID)).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.findOneOwned(USER_ID, 'not-a-uuid')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('soft-deletes an owned itinerary and rejects unowned delete with 404', async () => {
    prisma.itinerary.findFirst.mockResolvedValueOnce({
      id: ITIN_ID,
      userId: USER_ID,
    });
    prisma.itinerary.update.mockResolvedValueOnce({
      id: ITIN_ID,
      deletedAt: new Date(),
    });

    const res = await service.removeOwned(USER_ID, ITIN_ID);
    expect(res).toEqual({ id: ITIN_ID, deleted: true });

    prisma.itinerary.findFirst.mockResolvedValueOnce(null);
    await expect(service.removeOwned(USER_ID, ITIN_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});
