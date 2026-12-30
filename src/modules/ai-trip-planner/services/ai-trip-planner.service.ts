import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Region } from '@prisma/client';
import { NearbyPlacesDto } from '../dto/nearby-places.dto';
import { SendChatMessageDto, TripIntakeDto } from '../dto/send-chat-message.dto';
import { AiTripPlannerRepository } from '../repositories/ai-trip-planner.repository';

export interface ItinerarySlot {
  period: 'morning' | 'noon' | 'afternoon';
  label: string;
  timeRange: string;
  activity: string;
  villageSlug?: string;
}

export interface ChatVillageRef {
  id: string;
  slug: string;
  name: string;
  province: string;
  region: Region;
  address: string;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  visitDurationMinutes: number | null;
  estimatedCost: string | number | null;
}

export interface RouteStopRef {
  order: number;
  name: string;
  province: string;
  villageSlug: string;
  distanceFromPrevKm: number | null;
}

export interface BudgetWarningRef {
  isInsufficient: boolean;
  estimatedMinVnd: number;
  userBudgetVnd: number | null;
  deficitVnd: number;
  suggestedDays: number;
  message: string;
  costSavingTips: string[];
}

export interface NearbyPlaceItem {
  id: string;
  type: 'hotel' | 'restaurant';
  name: string;
  address: string;
  distanceText: string;
  priceRange: string;
  highlight: string;
}

export interface NearbyPlacesResponse {
  type: 'hotel' | 'restaurant';
  province: string;
  villageName: string | null;
  mode: 'gemini' | 'mock';
  items: NearbyPlaceItem[];
}

export interface AiChatResponse {
  reply: string;
  mode: 'gemini' | 'mock';
  matched: boolean;
  itinerary: ItinerarySlot[];
  villages: ChatVillageRef[];
  suggestedVillages: ChatVillageRef[];
  routeOrder: RouteStopRef[];
  routeSummary: string;
  budgetWarning?: BudgetWarningRef | null;
  savedTripId?: string | null;
  preferences: {
    region: Region | null;
    durationLabel: string;
    budgetText: string | null;
    departureLocation?: string | null;
    transportMode?: string | null;
    intercityTransport?: string | null;
    localTransport?: string | null;
    participantsCount?: number | null;
  };
}

type DbVillage = Awaited<
  ReturnType<AiTripPlannerRepository['findActiveVillagesForChat']>
>[number];

const REGION_LABEL: Record<Region, string> = {
  NORTH: 'Miền Bắc',
  CENTRAL: 'Miền Trung',
  SOUTH: 'Miền Nam',
};

const CITY_COORDS: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ['ha noi', 'hanoi'], lat: 21.0285, lng: 105.8542 },
  { keywords: ['bac ninh'], lat: 21.1861, lng: 106.0763 },
  { keywords: ['da nang'], lat: 16.0544, lng: 108.2022 },
  { keywords: ['hoi an', 'quang nam'], lat: 15.8801, lng: 108.338 },
  { keywords: ['hue'], lat: 16.4637, lng: 107.5909 },
  { keywords: ['tp hcm', 'ho chi minh', 'sai gon', 'hcm'], lat: 10.7769, lng: 106.7009 },
  { keywords: ['dong thap', 'cao lanh', 'sa dec'], lat: 10.4938, lng: 105.6882 },
  { keywords: ['can tho'], lat: 10.0452, lng: 105.7469 },
];

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toCoordNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function resolveDepartureCoords(
  departure?: string | null,
): { lat: number; lng: number } | null {
  if (!departure) return null;
  const norm = normalizeVi(departure);
  for (const city of CITY_COORDS) {
    if (city.keywords.some((kw) => norm.includes(kw))) {
      return { lat: city.lat, lng: city.lng };
    }
  }
  return null;
}

function optimizeVillageRouteOrder(
  villages: DbVillage[],
  anchorVillageId?: string,
  departureLocation?: string | null,
  departureLat?: number | null,
  departureLng?: number | null,
): { ordered: DbVillage[]; routeOrder: RouteStopRef[]; routeSummary: string } {
  if (villages.length === 0) {
    return { ordered: [], routeOrder: [], routeSummary: '' };
  }

  const remaining = [...villages];
  const ordered: DbVillage[] = [];
  const departureCoords =
    typeof departureLat === 'number' &&
    typeof departureLng === 'number' &&
    Number.isFinite(departureLat) &&
    Number.isFinite(departureLng)
      ? { lat: departureLat, lng: departureLng }
      : resolveDepartureCoords(departureLocation);

  // Pick starting stop: nearest to departure if coords known, else anchorVillageId, else first
  let startIdx = 0;
  if (departureCoords) {
    let bestDist = Infinity;
    remaining.forEach((v, idx) => {
      const lat = toCoordNumber((v as { latitude?: unknown }).latitude);
      const lng = toCoordNumber((v as { longitude?: unknown }).longitude);
      if (lat !== null && lng !== null) {
        const d = haversineKm(departureCoords.lat, departureCoords.lng, lat, lng);
        if (d < bestDist) {
          bestDist = d;
          startIdx = idx;
        }
      }
    });
  } else if (anchorVillageId) {
    const idx = remaining.findIndex((v) => v.id === anchorVillageId);
    if (idx >= 0) startIdx = idx;
  }

  ordered.push(remaining.splice(startIdx, 1)[0]);

  // Nearest-neighbor greedy ordering to prevent backtracking/zigzagging
  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1];
    const curLat = toCoordNumber((current as { latitude?: unknown }).latitude);
    const curLng = toCoordNumber((current as { longitude?: unknown }).longitude);

    let nextIdx = 0;
    if (curLat !== null && curLng !== null) {
      let bestDist = Infinity;
      remaining.forEach((candidate, idx) => {
        const cLat = toCoordNumber((candidate as { latitude?: unknown }).latitude);
        const cLng = toCoordNumber((candidate as { longitude?: unknown }).longitude);
        if (cLat !== null && cLng !== null) {
          const d = haversineKm(curLat, curLng, cLat, cLng);
          if (d < bestDist) {
            bestDist = d;
            nextIdx = idx;
          }
        }
      });
    }
    ordered.push(remaining.splice(nextIdx, 1)[0]);
  }

  const routeOrder: RouteStopRef[] = ordered.map((v, idx) => {
    const lat = toCoordNumber((v as { latitude?: unknown }).latitude);
    const lng = toCoordNumber((v as { longitude?: unknown }).longitude);
    let distanceFromPrevKm: number | null = null;
    if (idx === 0 && departureCoords && lat !== null && lng !== null) {
      distanceFromPrevKm = haversineKm(
        departureCoords.lat,
        departureCoords.lng,
        lat,
        lng,
      );
    } else if (idx > 0 && lat !== null && lng !== null) {
      const prev = ordered[idx - 1];
      const pLat = toCoordNumber((prev as { latitude?: unknown }).latitude);
      const pLng = toCoordNumber((prev as { longitude?: unknown }).longitude);
      if (pLat !== null && pLng !== null) {
        distanceFromPrevKm = haversineKm(pLat, pLng, lat, lng);
      }
    }
    return {
      order: idx + 1,
      name: v.name,
      province: v.province,
      villageSlug: v.slug,
      distanceFromPrevKm,
    };
  });

  const stopsText = routeOrder
    .map((s) =>
      s.distanceFromPrevKm !== null
        ? `${s.name} (~${s.distanceFromPrevKm} km)`
        : s.name,
    )
    .join(' → ');
  const routeSummary = departureLocation
    ? `${departureLocation} → ${stopsText}`
    : stopsText;

  return { ordered, routeOrder, routeSummary };
}

function toVillageRef(v: DbVillage): ChatVillageRef {
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    province: v.province,
    region: v.region,
    address: v.address,
    latitude: toCoordNumber((v as { latitude?: unknown }).latitude),
    longitude: toCoordNumber((v as { longitude?: unknown }).longitude),
    openingHours: v.openingHours ?? null,
    visitDurationMinutes: v.visitDurationMinutes ?? null,
    estimatedCost:
      v.estimatedCost !== null && v.estimatedCost !== undefined
        ? Number(v.estimatedCost)
        : null,
  };
}

function detectRegion(normalizedPrompt: string): Region | null {
  if (
    normalizedPrompt.includes('mien bac') ||
    normalizedPrompt.includes('ha noi') ||
    normalizedPrompt.includes('bac ninh')
  ) {
    return Region.NORTH;
  }
  if (
    normalizedPrompt.includes('mien trung') ||
    normalizedPrompt.includes('hoi an') ||
    normalizedPrompt.includes('quang nam') ||
    normalizedPrompt.includes('da nang') ||
    normalizedPrompt.includes('hue')
  ) {
    return Region.CENTRAL;
  }
  if (
    normalizedPrompt.includes('mien nam') ||
    normalizedPrompt.includes('dong thap') ||
    normalizedPrompt.includes('can tho') ||
    normalizedPrompt.includes('sai gon')
  ) {
    return Region.SOUTH;
  }
  return null;
}

function detectDuration(normalizedPrompt: string): string {
  if (normalizedPrompt.includes('nua ngay')) return 'Nửa ngày';
  if (
    normalizedPrompt.includes('cuoi tuan') ||
    normalizedPrompt.includes('2 ngay')
  ) {
    return '2 ngày / cuối tuần';
  }
  if (normalizedPrompt.includes('3 ngay')) return '3 ngày';
  return '1 ngày';
}

function detectBudget(prompt: string): string | null {
  const match = prompt.match(
    /(?:^|[\s,(])(\d+(?:[.,]\d+)?\s*(?:k|nghin|ngàn|ngan|trieu|triệu|vnđ|vnd|đ)(?=$|[\s,.;:!?)]))/i,
  );
  return match ? match[1].trim() : null;
}

function formatCost(cost: string | number | null): string {
  if (cost === null || cost === undefined) return 'Đang cập nhật';
  const num = Number(cost);
  if (!Number.isFinite(num)) return String(cost);
  return `~${num.toLocaleString('vi-VN')}đ / người (tham khảo)`;
}

function parseBudgetVnd(budgetText?: string | null): number | null {
  if (!budgetText) return null;
  const norm = normalizeVi(budgetText);
  const match = norm.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  const rawNum = Number(match[1].replace(/,/g, '.'));
  if (!Number.isFinite(rawNum) || rawNum <= 0) return null;
  if (norm.includes('trieu') || norm.includes('tr')) {
    return Math.round(rawNum * 1_000_000);
  }
  if (norm.includes('nghin') || norm.includes('ngan') || norm.includes('k')) {
    return Math.round(rawNum * 1_000);
  }
  const digitsOnly = budgetText.replace(/[^\d]/g, '');
  const parsedInt = Number(digitsOnly);
  if (Number.isFinite(parsedInt) && parsedInt >= 10000) {
    return parsedInt;
  }
  return Math.round(rawNum * (rawNum < 100 ? 1_000_000 : 1_000));
}

function inferDurationDays(
  intake: TripIntakeDto | undefined,
  durationLabel: string,
): number {
  if (intake?.durationDays && intake.durationDays >= 1) {
    return intake.durationDays;
  }
  const match = durationLabel.match(/(\d+)\s*ngày/i);
  if (match) {
    const days = Number(match[1]);
    if (Number.isFinite(days) && days >= 1) return days;
  }
  return 1;
}

function analyzeBudgetFeasibility(
  intake: TripIntakeDto | undefined,
  durationLabel: string,
  budgetText: string | null,
  villages: DbVillage[],
): BudgetWarningRef | null {
  const userBudgetVnd = parseBudgetVnd(budgetText);
  if (!userBudgetVnd) return null;

  const days = inferDurationDays(intake, durationLabel);
  const participants = Math.max(1, intake?.participantsCount ?? 1);
  const dailyMinPerPerson = 450_000;
  const intercityNorm = normalizeVi(intake?.intercityTransport ?? '');
  const intercityPerPerson = intercityNorm.includes('may bay')
    ? 2_200_000
    : intercityNorm.includes('tau')
      ? 900_000
      : intercityNorm.includes('xe khach')
        ? 500_000
        : 0;
  const villagesCostPerPerson = villages.reduce(
    (sum, v) => sum + (v.estimatedCost ? Number(v.estimatedCost) : 100_000),
    0,
  );

  const estimatedMinVnd =
    (days * dailyMinPerPerson + intercityPerPerson + villagesCostPerPerson) *
    participants;

  if (userBudgetVnd >= estimatedMinVnd) return null;

  const deficitVnd = estimatedMinVnd - userBudgetVnd;
  const affordableDays = Math.max(
    1,
    Math.floor(
      (userBudgetVnd / participants - intercityPerPerson - villagesCostPerPerson) /
        dailyMinPerPerson,
    ),
  );

  const costSavingTips: string[] = [];
  if (intercityNorm.includes('may bay')) {
    costSavingTips.push(
      'Đổi từ Máy bay sang Tàu hỏa hoặc Xe khách giường nằm (giảm ~1.200.000đ – 1.700.000đ/người).',
    );
  }
  const localNorm = normalizeVi(
    intake?.localTransport ?? intake?.transportMode ?? '',
  );
  if (localNorm.includes('taxi') || localNorm.includes('grab') || localNorm.includes('o to')) {
    costSavingTips.push(
      'Thuê xe máy (~120.000đ/ngày) hoặc đi xe buýt thay vì Taxi/Grab (tiết kiệm ~250.000đ – 400.000đ/ngày).',
    );
  }
  costSavingTips.push(
    'Chọn nhà nghỉ/homestay bình dân (250.000đ – 380.000đ/đêm) thay vì khách sạn cao cấp.',
    'Ưu tiên quán cơm bình dân, chợ địa phương (35.000đ – 60.000đ/phần) và các làng nghề miễn phí vé vào cửa.',
  );

  return {
    isInsufficient: true,
    estimatedMinVnd,
    userBudgetVnd,
    deficitVnd,
    suggestedDays: Math.min(days, affordableDays),
    message: `Ngân sách ${userBudgetVnd.toLocaleString('vi-VN')}đ cho ${days} ngày (${participants} người) hiện thấp hơn mức tối thiểu ước tính (~${estimatedMinVnd.toLocaleString('vi-VN')}đ, thiếu ~${deficitVnd.toLocaleString('vi-VN')}đ).`,
    costSavingTips,
  };
}

function buildMockItinerary(
  orderedVillages: DbVillage[],
  routeSummary: string,
  durationLabel: string,
  budgetText: string | null,
  intake?: TripIntakeDto,
  budgetWarning?: BudgetWarningRef | null,
): { reply: string; itinerary: ItinerarySlot[] } {
  const primary = orderedVillages[0];
  const secondary = orderedVillages[1];
  const primaryExp = primary.experiences[0]?.title;
  const secondaryExp = secondary?.experiences[0]?.title;

  const transportSummary = [
    intake?.intercityTransport
      ? `chặng đến: ${intake.intercityTransport}`
      : null,
    intake?.localTransport
      ? `tại chỗ: ${intake.localTransport}`
      : intake?.transportMode
        ? intake.transportMode
        : null,
  ]
    .filter(Boolean)
    .join(', ');

  const departText = intake?.departureLocation
    ? `Xuất phát từ ${intake.departureLocation}${transportSummary ? ` (${transportSummary})` : ''} tới `
    : 'Di chuyển tới ';
  const groupText = intake?.participantsCount
    ? ` (${intake.participantsCount} người)`
    : '';
  const startLabel = intake?.startTime || '08:30';
  const endLabel = intake?.endTime || '16:30';

  const diningText = intake?.diningPreference
    ? ` Ưu tiên ăn uống: ${intake.diningPreference}.`
    : '';
  const restText = intake?.restPreference
    ? ` Nghỉ ngơi: ${intake.restPreference}.`
    : '';
  const extraPlaces =
    intake?.desiredPlaces && intake.desiredPlaces.length > 0
      ? ` Kết hợp ghé: ${intake.desiredPlaces.join(', ')} trên cùng tuyến.`
      : '';

  let strategyNote = '';
  if (budgetWarning?.isInsufficient) {
    if (intake?.budgetStrategy === 'shorten_days') {
      strategyNote = ` Đã điều chỉnh gợi ý rút gọn còn ${budgetWarning.suggestedDays} ngày để vừa ngân sách ${budgetText ?? ''}.`;
    } else if (intake?.budgetStrategy === 'budget_optimize') {
      strategyNote =
        ' Đã chuyển sang phương án tiết kiệm tối đa (xe khách/xe máy, quán bình dân, ưu tiên làng nghề miễn phí).';
    } else {
      strategyNote = ` Lưu ý: ${budgetWarning.message}`;
    }
  }

  const itinerary: ItinerarySlot[] = [
    {
      period: 'morning',
      label: 'Buổi sáng',
      timeRange: `${startLabel} – 11:30`,
      activity: `${departText}${primary.name} (${primary.address})${groupText}. Giờ mở cửa: ${primary.openingHours || 'Đang cập nhật'}. ${primaryExp ? `Trải nghiệm nổi bật: ${primaryExp}.` : 'Tham quan không gian nghề truyền thống và trò chuyện cùng nghệ nhân.'}`,
      villageSlug: primary.slug,
    },
    {
      period: 'noon',
      label: 'Buổi trưa',
      timeRange: '11:30 – 13:30',
      activity: `Nghỉ trưa và thưởng thức ẩm thực địa phương khu vực ${primary.province}.${diningText}${restText}${budgetText ? ` Dự trù ngân sách tham khảo: ${budgetText}.` : ' Chi phí ăn uống mang tính tham khảo.'}`,
    },
    {
      period: 'afternoon',
      label: 'Buổi chiều',
      timeRange: `13:30 – ${endLabel}`,
      activity: secondary
        ? `Di chuyển thuận tuyến tới ${secondary.name} (${secondary.address}) để tránh đi vòng. ${secondaryExp ? `Hoạt động gợi ý: ${secondaryExp}.` : 'Khám phá quy trình chế tác và chụp ảnh lưu niệm.'}${extraPlaces} Chi phí tham khảo tại ${primary.name}: ${formatCost(primary.estimatedCost !== null ? Number(primary.estimatedCost) : null)}.`
        : `Tiếp tục khám phá ${primary.name}, xem công đoạn hoàn thiện sản phẩm và chụp ảnh lưu niệm.${extraPlaces} Thời lượng gợi ý: ${primary.visitDurationMinutes ? `${primary.visitDurationMinutes} phút` : 'Đang cập nhật'}. Chi phí tham khảo: ${formatCost(primary.estimatedCost !== null ? Number(primary.estimatedCost) : null)}.`,
      villageSlug: (secondary ?? primary).slug,
    },
  ];

  const names = orderedVillages.map((v) => v.name).join(' và ');
  const reply = `Mình đã tối ưu lộ trình ${durationLabel.toLowerCase()} theo tuyến: ${routeSummary || names}${budgetText ? ` (ngân sách tham khảo: ${budgetText})` : ''}. Lịch trình sắp xếp thuận chiều di chuyển để hạn chế đi vòng.${strategyNote}`;

  return { reply, itinerary };
}

@Injectable()
export class AiTripPlannerService {
  private readonly logger = new Logger(AiTripPlannerService.name);

  constructor(
    private readonly aiTripPlannerRepository: AiTripPlannerRepository,
    private readonly configService: ConfigService,
  ) {}

  findMySessions(userId: string) {
    return this.aiTripPlannerRepository.findSessionsByUser(userId);
  }

  async chat(
    dto: SendChatMessageDto,
    userId?: string,
  ): Promise<AiChatResponse> {
    const prompt = dto.content.trim();
    const intake = dto.intake;
    const normalizedPrompt = normalizeVi(
      [
        prompt,
        intake?.departureLocation ?? '',
        ...(intake?.destinationProvinces ?? []),
        ...(intake?.desiredPlaces ?? []),
      ].join(' '),
    );
    const region = detectRegion(normalizedPrompt);
    const durationLabel =
      intake?.startTime && intake?.endTime
        ? `${intake.startTime} → ${intake.endTime}`
        : detectDuration(normalizedPrompt);
    const budgetText = intake?.budget?.trim() || detectBudget(prompt);

    const activeVillages =
      await this.aiTripPlannerRepository.findActiveVillagesForChat();

    const pastTrips = userId
      ? await this.aiTripPlannerRepository
          .findRecentItinerariesByUser(userId)
          .catch(() => [])
      : [];
    const pastVillageIds = new Set(
      pastTrips.flatMap((t) => t.selectedVillageIds ?? []),
    );

    if (activeVillages.length === 0) {
      return {
        reply:
          'Hiện hệ thống chưa có dữ liệu làng nghề nào đang hoạt động để lập lịch trình. Bạn vui lòng quay lại sau nhé.',
        mode: 'mock',
        matched: false,
        itinerary: [],
        villages: [],
        suggestedVillages: [],
        routeOrder: [],
        routeSummary: '',
        preferences: {
          region,
          durationLabel,
          budgetText,
          departureLocation: intake?.departureLocation ?? null,
          transportMode: intake?.transportMode ?? null,
          participantsCount: intake?.participantsCount ?? null,
        },
      };
    }

    const selectedById = new Map<string, DbVillage>();
    if (dto.villageId) {
      const anchor = activeVillages.find((v) => v.id === dto.villageId);
      if (anchor) selectedById.set(anchor.id, anchor);
    }
    if (intake?.desiredVillageIds?.length) {
      for (const vid of intake.desiredVillageIds) {
        const found = activeVillages.find((v) => v.id === vid);
        if (found) selectedById.set(found.id, found);
      }
    }

    const textMatched = activeVillages.filter((v) => {
      const normName = normalizeVi(v.name);
      const shortName = normName.replace(/^lang\s+/, '');
      const normSlug = v.slug.replace(/-/g, ' ');
      return (
        normalizedPrompt.includes(normName) ||
        (shortName.length >= 4 && normalizedPrompt.includes(shortName)) ||
        normalizedPrompt.includes(normSlug)
      );
    });
    for (const v of textMatched) {
      selectedById.set(v.id, v);
    }

    let matchedVillages = Array.from(selectedById.values());

    if (
      matchedVillages.length === 0 &&
      intake?.destinationProvinces &&
      intake.destinationProvinces.length > 0
    ) {
      const targetProvinces = new Set(
        intake.destinationProvinces.map((p) => normalizeVi(p)),
      );
      matchedVillages = activeVillages
        .filter((v) => {
          const normProv = normalizeVi(v.province);
          return (
            Array.from(targetProvinces).some(
              (tp) => normProv.includes(tp) || tp.includes(normProv),
            ) && !pastVillageIds.has(v.id)
          );
        })
        .slice(0, 4);
      if (matchedVillages.length === 0) {
        matchedVillages = activeVillages
          .filter((v) => {
            const normProv = normalizeVi(v.province);
            return Array.from(targetProvinces).some(
              (tp) => normProv.includes(tp) || tp.includes(normProv),
            );
          })
          .slice(0, 4);
      }
    }

    if (matchedVillages.length === 0 && region) {
      matchedVillages = activeVillages
        .filter((v) => v.region === region)
        .slice(0, 3);
    }

    const askingUnknownVillage =
      matchedVillages.length === 0 &&
      (normalizedPrompt.includes('lang ') ||
        normalizedPrompt.includes('gom ') ||
        normalizedPrompt.includes('lua ') ||
        normalizedPrompt.includes('moc '));

    if (matchedVillages.length === 0 && askingUnknownVillage) {
      const suggestions = activeVillages.slice(0, 4).map(toVillageRef);
      return {
        reply: `Mình chưa có dữ liệu về làng nghề bạn nhắc tới trong hệ thống. Bạn có thể chọn một trong các làng nghề đang có sẵn bên dưới để mình lập lịch trình chính xác nhé!`,
        mode: 'mock',
        matched: false,
        itinerary: [],
        villages: [],
        suggestedVillages: suggestions,
        routeOrder: [],
        routeSummary: '',
        preferences: {
          region,
          durationLabel,
          budgetText,
          departureLocation: intake?.departureLocation ?? null,
          transportMode: intake?.transportMode ?? null,
          participantsCount: intake?.participantsCount ?? null,
        },
      };
    }

    if (matchedVillages.length === 0) {
      matchedVillages = activeVillages.slice(0, 2);
    } else {
      // Keep anchor village + up to 4 stops total for realistic routing
      matchedVillages = matchedVillages.slice(0, 4);
    }

    const { ordered, routeOrder, routeSummary } = optimizeVillageRouteOrder(
      matchedVillages,
      dto.villageId,
      intake?.departureLocation,
      intake?.departureLat,
      intake?.departureLng,
    );

    const budgetWarning = analyzeBudgetFeasibility(
      intake,
      durationLabel,
      budgetText,
      ordered,
    );

    const mockResult = buildMockItinerary(
      ordered,
      routeSummary,
      durationLabel,
      budgetText,
      intake,
      budgetWarning,
    );

    const apiKey = this.configService.get<string>('ai.geminiApiKey') || '';
    let reply = mockResult.reply;
    let itinerary = mockResult.itinerary;
    let mode: 'gemini' | 'mock' = 'mock';

    if (apiKey) {
      const geminiResult = await this.tryGenerateWithGemini(
        apiKey,
        prompt,
        ordered,
        routeSummary,
        durationLabel,
        budgetText,
        intake,
        budgetWarning,
        pastTrips.map((t) => t.title),
      );
      if (geminiResult) {
        reply = geminiResult.reply;
        if (geminiResult.itinerary.length > 0) {
          itinerary = geminiResult.itinerary;
        }
        mode = 'gemini';
      }
    }

    let savedTripId: string | null = null;
    if (userId && ordered.length > 0) {
      try {
        const created =
          await this.aiTripPlannerRepository.createPlannedItinerary({
            userId,
            title: `Lộ trình ${ordered.map((v) => v.name).slice(0, 2).join(' & ')}`,
            description: reply,
            region: region ?? ordered[0].region,
            durationDays: inferDurationDays(intake, durationLabel),
            estimatedBudget: parseBudgetVnd(budgetText),
            departureAddress: intake?.departureLocation ?? null,
            departureLat: intake?.departureLat ?? null,
            departureLng: intake?.departureLng ?? null,
            destinationProvinces:
              intake?.destinationProvinces ??
              Array.from(new Set(ordered.map((v) => v.province))),
            selectedVillageIds: ordered.map((v) => v.id),
            intercityTransport: intake?.intercityTransport ?? null,
            localTransport:
              intake?.localTransport ?? intake?.transportMode ?? null,
            participantsCount: intake?.participantsCount ?? null,
            budgetStrategy: intake?.budgetStrategy ?? null,
            aiAnalysis: reply,
            scheduleData: {
              days: [
                {
                  day: 1,
                  title: durationLabel,
                  slots: itinerary,
                },
              ],
              routeOrder,
              routeSummary,
            } as unknown as Prisma.InputJsonValue,
          });
        savedTripId = created.id;
      } catch (err) {
        this.logger.warn(
          `Could not auto-save planned itinerary: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
      }
    }

    return {
      reply,
      mode,
      matched: true,
      itinerary,
      villages: ordered.map(toVillageRef),
      suggestedVillages: [],
      routeOrder,
      routeSummary,
      budgetWarning,
      savedTripId,
      preferences: {
        region,
        durationLabel,
        budgetText,
        departureLocation: intake?.departureLocation ?? null,
        transportMode: intake?.transportMode ?? null,
        intercityTransport: intake?.intercityTransport ?? null,
        localTransport: intake?.localTransport ?? null,
        participantsCount: intake?.participantsCount ?? null,
      },
    };
  }

  private async tryGenerateWithGemini(
    apiKey: string,
    userPrompt: string,
    villages: DbVillage[],
    routeSummary: string,
    durationLabel: string,
    budgetText: string | null,
    intake?: TripIntakeDto,
    budgetWarning?: BudgetWarningRef | null,
    pastTripTitles: string[] = [],
  ): Promise<{ reply: string; itinerary: ItinerarySlot[] } | null> {
    const model =
      this.configService.get<string>('ai.geminiModel') ||
      'gemini-flash-lite-latest';
    const timeoutMs = this.configService.get<number>('ai.timeoutMs') || 15000;

    const validSlugs = new Set(villages.map((v) => v.slug));
    const contextLines = villages.map((v, idx) => ({
      order: idx + 1,
      name: v.name,
      slug: v.slug,
      address: v.address,
      province: v.province,
      region: REGION_LABEL[v.region],
      openingHours: v.openingHours || 'Đang cập nhật',
      visitDurationMinutes: v.visitDurationMinutes || 'Đang cập nhật',
      estimatedCost:
        v.estimatedCost !== null ? Number(v.estimatedCost) : 'Đang cập nhật',
      experiences: v.experiences.map((e) => e.title),
    }));

    const intakeLines = [
      `Điểm xuất phát: ${intake?.departureLocation || 'Linh hoạt'}`,
      `Thời gian: ${intake?.startTime || '08:00'} đến ${intake?.endTime || '17:00'} (${durationLabel})`,
      `Số người: ${intake?.participantsCount || 'Không nêu'}`,
      `Ngân sách dự kiến: ${budgetText || 'Linh hoạt'}`,
      `Phương tiện đến vùng/tỉnh: ${intake?.intercityTransport || 'Linh hoạt'}`,
      `Phương tiện tại địa phương: ${intake?.localTransport || intake?.transportMode || 'Linh hoạt'}`,
      `Nhu cầu ăn uống: ${intake?.diningPreference || 'Đặc sản địa phương phù hợp ngân sách'}`,
      `Nhu cầu nghỉ ngơi: ${intake?.restPreference || 'Nghỉ trưa thuận tiện gần điểm tham quan'}`,
      `Sở thích vui chơi/trải nghiệm: ${intake?.activityInterests?.join(', ') || 'Trải nghiệm làng nghề'}`,
      intake?.desiredPlaces?.length
        ? `Địa điểm khác muốn ghé: ${intake.desiredPlaces.join(', ')}`
        : null,
      pastTripTitles.length
        ? `Lịch sử chuyến đi trước đây của người dùng (tham khảo để tránh trùng lặp): ${pastTripTitles.join(', ')}`
        : null,
      budgetWarning?.isInsufficient
        ? `CẢNH BÁO NGÂN SÁCH: ${budgetWarning.message}. Chiến lược: ${intake?.budgetStrategy || 'budget_optimize'}. Gợi ý cắt giảm bắt buộc: ${budgetWarning.costSavingTips.join(' | ')}`
        : null,
      `Thứ tự tuyến đường đã tối ưu (BẮT BUỘC giữ đúng thứ tự để không đi vòng/ngược đường): ${routeSummary}`,
    ]
      .filter(Boolean)
      .join('\n');

    const instruction = [
      'Bạn là trợ lý lên lịch trình làng nghề Apex Culture (100% phi thương mại, tuyệt đối không gợi ý mua bán/giỏ hàng/thanh toán).',
      'Chỉ sử dụng đúng dữ liệu làng nghề sau, tuyệt đối không bịa giờ mở cửa, địa chỉ hay chi phí:',
      JSON.stringify(contextLines),
      'Thông tin thu thập từ người dùng:',
      intakeLines,
      `Yêu cầu bổ sung: ${userPrompt}`,
      'Hãy lập lịch trình thực tế, bao gồm: địa điểm ăn uống, nghỉ ngơi, hoạt động trải nghiệm, các làng nghề theo đúng thứ tự tối ưu và hướng dẫn tuyến đường hợp lý giữa các điểm.',
      'Trả về DUY NHẤT JSON hợp lệ theo schema:',
      '{"reply":"string ngắn gọn 2-4 câu tiếng Việt tóm tắt tuyến đường và chi phí tham khảo","itinerary":[{"period":"morning|noon|afternoon","label":"string","timeRange":"HH:MM – HH:MM","activity":"string chi tiết gồm di chuyển, hoạt động, ăn uống/nghỉ ngơi","villageSlug":"slug hoặc bỏ trống"}]}',
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            generationConfig: { responseMimeType: 'application/json' },
            contents: [{ role: 'user', parts: [{ text: instruction }] }],
          }),
        });

        if (response.status === 503 && attempt === 0) {
          this.logger.warn('Gemini API returned HTTP 503, retrying once...');
          continue;
        }
        if (!response.ok) {
          this.logger.warn(`Gemini API returned HTTP ${response.status}`);
          return null;
        }

        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (!rawText) return null;

        const parsed = JSON.parse(rawText) as {
          reply?: string;
          itinerary?: Array<{
            period?: string;
            label?: string;
            timeRange?: string;
            activity?: string;
            villageSlug?: string;
          }>;
        };
        if (!parsed.reply || typeof parsed.reply !== 'string') return null;

        const slots: ItinerarySlot[] = Array.isArray(parsed.itinerary)
          ? parsed.itinerary
              .filter((s) => s && s.label && s.timeRange && s.activity)
              .map((s) => ({
                period:
                  s.period === 'morning' ||
                  s.period === 'noon' ||
                  s.period === 'afternoon'
                    ? s.period
                    : 'afternoon',
                label: String(s.label),
                timeRange: String(s.timeRange),
                activity: String(s.activity),
                ...(s.villageSlug && validSlugs.has(s.villageSlug)
                  ? { villageSlug: s.villageSlug }
                  : {}),
              }))
          : [];

        return { reply: parsed.reply.trim(), itinerary: slots };
      } catch (err) {
        this.logger.warn(
          `Gemini API fallback to mock: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    return null;
  }

  async suggestNearbyPlaces(
    dto: NearbyPlacesDto,
  ): Promise<NearbyPlacesResponse> {
    const province = dto.province.trim();
    const villageName = dto.villageName?.trim() || null;
    const budgetVnd = parseBudgetVnd(dto.budget);
    const isBudgetTight = budgetVnd !== null && budgetVnd <= 600_000;

    const fallbackItems: NearbyPlaceItem[] =
      dto.type === 'hotel'
        ? [
            {
              id: 'hotel-1',
              type: 'hotel',
              name: `Homestay Di Sản ${province}`,
              address: `Trung tâm ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~1.5 km`
                : 'Khu vực trung tâm',
              priceRange: isBudgetTight
                ? '280.000đ – 420.000đ / đêm (tham khảo)'
                : '450.000đ – 650.000đ / đêm (tham khảo)',
              highlight: 'Không gian mộc truyền thống, gần điểm tham quan',
            },
            {
              id: 'hotel-2',
              type: 'hotel',
              name: `Nhà nghỉ Làng Nghề ${province}`,
              address: `Gần trục đường chính ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~2.2 km`
                : 'Thuận tiện đi lại',
              priceRange: '250.000đ – 380.000đ / đêm (tham khảo)',
              highlight: 'Phòng sạch sẽ, giá bình dân, hỗ trợ thuê xe máy',
            },
            {
              id: 'hotel-3',
              type: 'hotel',
              name: `Boutique Hotel Cẩm Phố ${province}`,
              address: `Khu phố du lịch ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~3.5 km`
                : 'Gần chợ & bến xe',
              priceRange: '750.000đ – 1.150.000đ / đêm (tham khảo)',
              highlight: 'Có bữa sáng địa phương, phòng gia đình rộng rãi',
            },
            {
              id: 'hotel-4',
              type: 'hotel',
              name: `Eco Lodge Vườn Xanh ${province}`,
              address: `Vùng ven ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~4.0 km`
                : 'Yên tĩnh, nhiều cây xanh',
              priceRange: '600.000đ – 900.000đ / đêm (tham khảo)',
              highlight: 'Phù hợp nghỉ dưỡng sau ngày trải nghiệm thủ công',
            },
          ]
        : [
            {
              id: 'rest-1',
              type: 'restaurant',
              name: `Quán Cơm Quê ${province}`,
              address: `Gần ${villageName || `trung tâm ${province}`}`,
              distanceText: villageName
                ? `Cách ${villageName} ~600 m`
                : 'Khu vực trung tâm',
              priceRange: '40.000đ – 75.000đ / phần (tham khảo)',
              highlight: 'Cơm niêu, cá kho tộ, rau luộc đặc sản địa phương',
            },
            {
              id: 'rest-2',
              type: 'restaurant',
              name: `Bếp Đặc Sản Vùng Miền ${province}`,
              address: `Đường trung tâm ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~1.4 km`
                : 'Dễ đỗ xe ô tô/xe máy',
              priceRange: '60.000đ – 120.000đ / người (tham khảo)',
              highlight: 'Phục vụ nhóm gia đình, có thực đơn chay theo yêu cầu',
            },
            {
              id: 'rest-3',
              type: 'restaurant',
              name: `Quán Bún & Bánh Truyền Thống ${province}`,
              address: `Chợ địa phương ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~900 m`
                : 'Ngay khu chợ sáng',
              priceRange: '30.000đ – 55.000đ / tô (tham khảo)',
              highlight: 'Món ăn sáng – trưa nhanh gọn, chuẩn vị bản địa',
            },
            {
              id: 'rest-4',
              type: 'restaurant',
              name: `Trà Quán & Ẩm Thực Cổ ${province}`,
              address: `Khu văn hóa ${province}`,
              distanceText: villageName
                ? `Cách ${villageName} ~2.0 km`
                : 'Không gian thoáng mát',
              priceRange: '50.000đ – 110.000đ / phần (tham khảo)',
              highlight: 'Thích hợp nghỉ trưa, uống trà thảo mộc & ăn nhẹ',
            },
          ];

    const apiKey = this.configService.get<string>('ai.geminiApiKey') || '';
    if (!apiKey) {
      return {
        type: dto.type,
        province,
        villageName,
        mode: 'mock',
        items: fallbackItems,
      };
    }

    const model =
      this.configService.get<string>('ai.geminiModel') ||
      'gemini-flash-lite-latest';
    const timeoutMs = this.configService.get<number>('ai.timeoutMs') || 15000;
    const label = dto.type === 'hotel' ? 'khách sạn / homestay' : 'quán ăn đặc sản';
    const instruction = [
      `Bạn là trợ lý du lịch văn hóa Apex Culture (100% phi thương mại, chỉ cung cấp giá tham khảo, tuyệt đối không mời đặt phòng/thanh toán).`,
      `Hãy gợi ý 4 ${label} thực tế hoặc phổ biến tại ${province}${villageName ? ` gần ${villageName}` : ''}, phù hợp ngân sách: ${dto.budget || 'linh hoạt'}.`,
      `Trả về DUY NHẤT JSON hợp lệ: {"items":[{"name":"string","address":"string","distanceText":"string","priceRange":"string (luôn kèm chữ tham khảo)","highlight":"string"}]}`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          generationConfig: { responseMimeType: 'application/json' },
          contents: [{ role: 'user', parts: [{ text: instruction }] }],
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            items?: Array<{
              name?: string;
              address?: string;
              distanceText?: string;
              priceRange?: string;
              highlight?: string;
            }>;
          };
          if (Array.isArray(parsed.items) && parsed.items.length > 0) {
            const items: NearbyPlaceItem[] = parsed.items
              .filter((x) => x && x.name && x.priceRange)
              .slice(0, 5)
              .map((x, idx) => ({
                id: `${dto.type}-${idx + 1}`,
                type: dto.type,
                name: String(x.name),
                address: String(x.address || province),
                distanceText: String(x.distanceText || `Khu vực ${province}`),
                priceRange: String(x.priceRange),
                highlight: String(x.highlight || 'Phù hợp lịch trình làng nghề'),
              }));
            if (items.length > 0) {
              return {
                type: dto.type,
                province,
                villageName,
                mode: 'gemini',
                items,
              };
            }
          }
        }
      }
    } catch (err) {
      this.logger.warn(
        `Nearby places Gemini fallback to mock: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    } finally {
      clearTimeout(timer);
    }

    return {
      type: dto.type,
      province,
      villageName,
      mode: 'mock',
      items: fallbackItems,
    };
  }
}
