import { ConfigService } from '@nestjs/config';
import { Region, VillageStatus } from '@prisma/client';
import { AiTripPlannerService } from './ai-trip-planner.service';
import { AiTripPlannerRepository } from '../repositories/ai-trip-planner.repository';

const SAMPLE_VILLAGES = [
  {
    id: '32383b17-47cf-497b-be4d-0dab51965f32',
    slug: 'lang-chieu-dinh-yen',
    name: 'Làng chiếu Định Yên',
    province: 'Đồng Tháp',
    region: Region.SOUTH,
    address: 'Xã Định Yên, Lấp Vò, Đồng Tháp',
    openingHours: '07:00 – 17:00',
    visitDurationMinutes: 150,
    estimatedCost: 50000,
    isVerified: true,
    viewCount: 120,
    status: VillageStatus.ACTIVE,
    craftType: { id: 'ct-1', name: 'Đan lát', slug: 'dan-lat' },
    experiences: [
      {
        id: 'exp-1',
        title: 'Dệt chiếu thủ công',
        description: null,
        durationMinutes: 60,
        estimatedCost: null,
      },
    ],
  },
  {
    id: 'c94df991-db18-49f8-a8ef-c549d2610435',
    slug: 'lang-moc-kim-bong',
    name: 'Làng mộc Kim Bồng',
    province: 'Quảng Nam',
    region: Region.CENTRAL,
    address: 'Cẩm Kim, Hội An, Quảng Nam',
    openingHours: '08:00 – 17:30',
    visitDurationMinutes: 120,
    estimatedCost: 40000,
    isVerified: true,
    viewCount: 95,
    status: VillageStatus.ACTIVE,
    craftType: { id: 'ct-2', name: 'Mộc', slug: 'moc' },
    experiences: [
      {
        id: 'exp-2',
        title: 'Chạm khắc gỗ cơ bản',
        description: null,
        durationMinutes: 45,
        estimatedCost: null,
      },
    ],
  },
];

describe('AiTripPlannerService (AV-21)', () => {
  let service: AiTripPlannerService;
  let repository: jest.Mocked<AiTripPlannerRepository>;
  let configService: ConfigService;

  beforeEach(() => {
    repository = {
      findSessionsByUser: jest.fn(),
      findActiveVillagesForChat: jest.fn().mockResolvedValue(SAMPLE_VILLAGES),
    } as unknown as jest.Mocked<AiTripPlannerRepository>;

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'ai.geminiApiKey') return '';
        if (key === 'ai.geminiModel') return 'gemini-2.5-flash';
        if (key === 'ai.timeoutMs') return 15000;
        return undefined;
      }),
    } as unknown as ConfigService;

    service = new AiTripPlannerService(repository, configService);
  });

  it('generates a DB-grounded Morning/Noon/Afternoon itinerary using preloaded villageId', async () => {
    const result = await service.chat({
      villageId: SAMPLE_VILLAGES[0].id,
      content: 'Lên lịch trình 1 ngày với ngân sách 300k',
    });

    expect(result.matched).toBe(true);
    expect(result.mode).toBe('mock');
    expect(result.itinerary).toHaveLength(3);
    expect(result.itinerary[0].period).toBe('morning');
    expect(result.itinerary[1].period).toBe('noon');
    expect(result.itinerary[2].period).toBe('afternoon');
    expect(result.villages[0].slug).toBe('lang-chieu-dinh-yen');
    expect(result.preferences.budgetText).toBe('300k');
  });

  it('matches active craft villages by region keyword', async () => {
    const result = await service.chat({
      content: 'Gợi ý lịch trình cuối tuần ở miền Trung',
    });

    expect(result.matched).toBe(true);
    expect(result.preferences.region).toBe(Region.CENTRAL);
    expect(result.villages.map((v) => v.slug)).toContain('lang-moc-kim-bong');
  });

  it('responds politely with available DB villages when asked about a missing village', async () => {
    const result = await service.chat({
      content: 'Lên lịch trình tham quan Làng gốm Bầu Trúc 1 ngày',
    });

    expect(result.matched).toBe(false);
    expect(result.itinerary).toHaveLength(0);
    expect(result.suggestedVillages.length).toBeGreaterThanOrEqual(2);
    expect(result.reply).toContain('chưa có dữ liệu');
  });

  it('handles empty active villages list gracefully', async () => {
    repository.findActiveVillagesForChat.mockResolvedValue([]);

    const result = await service.chat({
      content: 'Gợi ý lịch trình 1 ngày',
    });

    expect(result.matched).toBe(false);
    expect(result.suggestedVillages).toHaveLength(0);
  });

  it('optimizes route order from departure location and synthesizes full intake details', async () => {
    const villagesWithCoords = [
      {
        ...SAMPLE_VILLAGES[0],
        latitude: 10.37,
        longitude: 105.55,
      },
      {
        ...SAMPLE_VILLAGES[1],
        latitude: 15.87,
        longitude: 108.32,
      },
    ];
    repository.findActiveVillagesForChat.mockResolvedValue(
      villagesWithCoords as unknown as Awaited<
        ReturnType<AiTripPlannerRepository['findActiveVillagesForChat']>
      >,
    );

    const result = await service.chat({
      content: 'Lên lịch trình từ Hà Nội',
      intake: {
        departureLocation: 'Hà Nội',
        startTime: '07:30',
        endTime: '18:00',
        participantsCount: 3,
        budget: '800.000đ / người',
        transportMode: 'Ô tô',
        diningPreference: 'Đặc sản địa phương',
        restPreference: 'Nghỉ trưa gần điểm tham quan',
        activityInterests: ['Làm thủ công', 'Ẩm thực'],
        desiredVillageIds: [SAMPLE_VILLAGES[0].id, SAMPLE_VILLAGES[1].id],
        desiredPlaces: ['Phố cổ Hội An'],
      },
    });

    expect(result.matched).toBe(true);
    // From Hà Nội (~21.02, 105.85), Quảng Nam (15.87, 108.32) is much closer than Đồng Tháp (10.37, 105.55)
    expect(result.routeOrder[0].villageSlug).toBe('lang-moc-kim-bong');
    expect(result.routeOrder[1].villageSlug).toBe('lang-chieu-dinh-yen');
    expect(result.routeSummary).toContain('Hà Nội → Làng mộc Kim Bồng');
    expect(result.itinerary[0].timeRange).toContain('07:30');
    expect(result.itinerary[0].activity).toContain('Ô tô');
    expect(result.itinerary[0].activity).toContain('3 người');
    expect(result.itinerary[1].activity).toContain('Đặc sản địa phương');
    expect(result.itinerary[2].activity).toContain('Phố cổ Hội An');
  });
});
