import { NotFoundException } from '@nestjs/common';
import { CraftVillagesService } from './craft-villages.service';
import { CraftVillagesRepository } from '../repositories/craft-villages.repository';

describe('CraftVillagesService', () => {
  let service: CraftVillagesService;
  let repository: jest.Mocked<CraftVillagesRepository>;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findActiveBySlugOrId: jest.fn(),
      incrementViewCount: jest.fn(),
    } as unknown as jest.Mocked<CraftVillagesRepository>;

    service = new CraftVillagesService(repository);
  });

  it('returns active craft village detail with trip-prep metadata', async () => {
    const mockVillage = {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'lang-gom-thanh-ha',
      name: 'Làng gốm Thanh Hà',
      isVerified: true,
      viewCount: 1420,
      status: 'ACTIVE',
      experiences: [],
    };
    repository.findActiveBySlugOrId.mockResolvedValue(mockVillage as never);

    const result = await service.findOneActive('lang-gom-thanh-ha');

    expect(repository.findActiveBySlugOrId).toHaveBeenCalledWith(
      'lang-gom-thanh-ha',
    );
    expect(result).toEqual(mockVillage);
  });

  it('throws NotFoundException when village is missing or inactive', async () => {
    repository.findActiveBySlugOrId.mockResolvedValue(null);

    await expect(service.findOneActive('unknown-village')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('atomically increments view count for active village', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    repository.incrementViewCount.mockResolvedValue({
      id,
      viewCount: 1421,
    });

    const result = await service.incrementViewCount(id);

    expect(repository.incrementViewCount).toHaveBeenCalledWith(id);
    expect(result).toEqual({
      villageId: id,
      viewCount: 1421,
    });
  });

  it('throws NotFoundException when incrementing view count on inactive/missing village', async () => {
    repository.incrementViewCount.mockResolvedValue(null);

    await expect(
      service.incrementViewCount('22222222-2222-4222-8222-222222222222'),
    ).rejects.toThrow(NotFoundException);
  });
});
