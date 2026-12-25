import { Region, VillageStatus } from '@prisma/client';
import { CraftVillagesRepository } from '../repositories/craft-villages.repository';
import { CraftVillagesService } from './craft-villages.service';

describe('CraftVillagesService', () => {
  let service: CraftVillagesService;
  let mockRepo: jest.Mocked<CraftVillagesRepository>;

  beforeEach(() => {
    mockRepo = {
      findAll: jest.fn(),
    } as unknown as jest.Mocked<CraftVillagesRepository>;
    service = new CraftVillagesService(mockRepo);
  });

  it('should convert Decimal coordinates and estimatedCost to numbers for map markers', async () => {
    mockRepo.findAll.mockResolvedValue([
      {
        id: 'v-1',
        name: 'Làng gốm Thanh Hà',
        slug: 'gom-thanh-ha',
        shortDescription: 'Làng gốm cổ bên sông Thu Bồn',
        address: 'Thanh Hà, Hội An',
        province: 'Quảng Nam',
        region: Region.CENTRAL,
        latitude: 15.8775 as unknown as never,
        longitude: 108.3056 as unknown as never,
        openingHours: '08:00 - 17:30',
        estimatedCost: 150000 as unknown as never,
        visitDurationMinutes: 120,
        thumbnailUrl: 'https://example.com/thumb.jpg',
        coverImageUrl: 'https://example.com/cover.jpg',
        isVerified: true,
        viewCount: 10,
        status: VillageStatus.ACTIVE,
        craftType: { id: 'ct-1', name: 'Gốm', slug: 'gom' },
      },
    ]);

    const result = await service.findAll({ region: Region.CENTRAL });
    expect(mockRepo.findAll).toHaveBeenCalledWith({ region: Region.CENTRAL });
    expect(result).toHaveLength(1);
    expect(result[0].latitude).toBe(15.8775);
    expect(result[0].longitude).toBe(108.3056);
    expect(result[0].estimatedCost).toBe(150000);
  });
});
