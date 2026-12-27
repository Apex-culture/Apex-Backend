import { Test } from '@nestjs/testing';
import { SearchRepository } from '../repositories/search.repository';
import { SearchService } from './search.service';

describe('SearchService', () => {
  let service: SearchService;

  const mockVillages = [
    {
      id: 'v-thanh-ha',
      name: 'Làng gốm Thanh Hà',
      slug: 'lang-gom-thanh-ha',
      province: 'Quảng Nam',
      region: 'CENTRAL',
      shortDescription: 'Gốm đất nung truyền thống bên sông Thu Bồn',
      thumbnailUrl: 'https://example.com/thanh-ha.jpg',
      latitude: 15.8788,
      longitude: 108.3086,
      isVerified: true,
      viewCount: 1420,
      craftType: { id: 'ct-1', name: 'Gốm', slug: 'gom' },
    },
    {
      id: 'v-cam-ne',
      name: 'Làng chiếu Cẩm Nê',
      slug: 'lang-chieu-cam-ne',
      province: 'Đà Nẵng',
      region: 'CENTRAL',
      shortDescription: 'Nghề dệt chiếu cói truyền thống Hòa Tiến',
      thumbnailUrl: 'https://example.com/cam-ne.jpg',
      latitude: 15.9841,
      longitude: 108.1725,
      isVerified: true,
      viewCount: 745,
      craftType: { id: 'ct-2', name: 'Mây tre cói', slug: 'may-tre-coi' },
    },
  ];

  const mockPosts = [
    {
      id: 'p-1',
      title: 'Kinh nghiệm tham quan nón lá Chuông',
      status: 'PUBLISHED',
      isVerified: true,
      publishedAt: new Date('2026-12-20T08:00:00.000Z'),
      villageId: null,
      village: null,
      author: { id: 'u-1', fullName: 'Nguyễn Minh Anh' },
    },
  ];

  const mockRepo = {
    findPublicVillages: jest.fn(),
    findPublicPosts: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRepo.findPublicVillages.mockResolvedValue(mockVillages);
    mockRepo.findPublicPosts.mockResolvedValue(mockPosts);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SearchService,
        { provide: SearchRepository, useValue: mockRepo },
      ],
    }).compile();

    service = moduleRef.get(SearchService);
  });

  it('matches Vietnamese keywords case-insensitively and diacritic-insensitively', async () => {
    const byVillage = await service.search('thanh ha');
    expect(byVillage.isEmpty).toBe(false);
    expect(byVillage.villages.map((v) => v.id)).toEqual(['v-thanh-ha']);

    const byProvince = await service.search('da nang');
    expect(byProvince.villages.map((v) => v.id)).toEqual(['v-cam-ne']);

    const byCraft = await service.search('gom');
    expect(byCraft.villages.map((v) => v.id)).toEqual(['v-thanh-ha']);

    const byPostTitle = await service.search('non la');
    expect(byPostTitle.posts.map((p) => p.id)).toEqual(['p-1']);
  });

  it('returns empty array for suggestions when query is under 2 characters', async () => {
    await expect(service.getSuggestions('g')).resolves.toEqual([]);
    await expect(service.getSuggestions('   ')).resolves.toEqual([]);

    const suggestions = await service.getSuggestions('thanh ha', 8);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).toMatchObject({
      type: 'village',
      title: 'Làng gốm Thanh Hà',
      slug: 'lang-gom-thanh-ha',
    });
  });

  it('returns isEmpty: true and featuredVillages fallback when no matches are found', async () => {
    const result = await service.search('khong ton tai 999');
    expect(result.isEmpty).toBe(true);
    expect(result.villages).toEqual([]);
    expect(result.posts).toEqual([]);
    expect(result.featuredVillages).toHaveLength(2);
    expect(result.featuredVillages[0].id).toBe('v-thanh-ha');
  });
});
