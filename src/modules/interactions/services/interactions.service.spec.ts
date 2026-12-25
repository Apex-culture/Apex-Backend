import { NotFoundException } from '@nestjs/common';
import { VillageStatus } from '@prisma/client';
import { InteractionsService } from './interactions.service';
import { InteractionsRepository } from '../repositories/interactions.repository';
import { PrismaService } from '../../../database/prisma.service';

describe('InteractionsService & InteractionsRepository', () => {
  let service: InteractionsService;
  let repository: InteractionsRepository;
  let prisma: {
    craftVillage: { findFirst: jest.Mock };
    savedVillage: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      craftVillage: { findFirst: jest.fn() },
      savedVillage: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };
    repository = new InteractionsRepository(prisma as unknown as PrismaService);
    service = new InteractionsService(repository);
  });

  it('creates a saved village record when not yet saved', async () => {
    const userId = 'user-1';
    const villageId = '11111111-1111-4111-8111-111111111111';
    prisma.craftVillage.findFirst.mockResolvedValue({ id: villageId });
    prisma.savedVillage.findUnique.mockResolvedValue(null);
    prisma.savedVillage.create.mockResolvedValue({
      id: 'saved-1',
      userId,
      villageId,
    });

    const result = await service.toggleSavedVillage(userId, villageId);

    expect(prisma.craftVillage.findFirst).toHaveBeenCalledWith({
      where: {
        id: villageId,
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      select: { id: true },
    });
    expect(prisma.savedVillage.create).toHaveBeenCalledWith({
      data: { userId, villageId },
    });
    expect(result).toEqual({ villageId, isSaved: true });
  });

  it('deletes the saved village record when already saved', async () => {
    const userId = 'user-1';
    const villageId = '11111111-1111-4111-8111-111111111111';
    prisma.craftVillage.findFirst.mockResolvedValue({ id: villageId });
    prisma.savedVillage.findUnique.mockResolvedValue({ id: 'saved-1' });
    prisma.savedVillage.delete.mockResolvedValue({ id: 'saved-1' });

    const result = await service.toggleSavedVillage(userId, villageId);

    expect(prisma.savedVillage.delete).toHaveBeenCalledWith({
      where: { id: 'saved-1' },
    });
    expect(result).toEqual({ villageId, isSaved: false });
  });

  it('throws NotFoundException when village is missing or inactive', async () => {
    prisma.craftVillage.findFirst.mockResolvedValue(null);

    await expect(
      service.toggleSavedVillage(
        'user-1',
        '22222222-2222-4222-8222-222222222222',
      ),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.savedVillage.findUnique).not.toHaveBeenCalled();
  });

  it('returns saved villages for current user', async () => {
    prisma.savedVillage.findMany.mockResolvedValue([{ id: 'saved-1' }]);

    const result = await service.getUserSavedVillages('user-1');

    expect(prisma.savedVillage.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      include: { village: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toEqual([{ id: 'saved-1' }]);
  });
});
