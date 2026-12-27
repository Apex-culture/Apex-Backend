import { Injectable } from '@nestjs/common';
import { SearchRepository } from '../repositories/search.repository';

export interface SearchSuggestionItem {
  id: string;
  type: 'village' | 'post';
  title: string;
  subtitle: string;
  slug: string;
  villageId?: string;
}

export interface SearchVillageDto {
  id: string;
  name: string;
  slug: string;
  province: string;
  region: string;
  craftType: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  isVerified: boolean;
}

export interface SearchPostDto {
  id: string;
  title: string;
  villageId: string | null;
  villageName: string | null;
  villageSlug: string | null;
  province: string | null;
  authorName: string;
  isVerified: boolean;
  publishedAt: string | null;
}

export interface SearchResponseDto {
  query: string;
  villages: SearchVillageDto[];
  posts: SearchPostDto[];
  isEmpty: boolean;
  featuredVillages: SearchVillageDto[];
}

export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function matchesKeyword(
  normalizedQuery: string,
  ...fields: Array<string | null | undefined>
): boolean {
  if (!normalizedQuery) return false;
  return fields.some(
    (field) =>
      typeof field === 'string' &&
      normalizeVietnameseText(field).includes(normalizedQuery),
  );
}

@Injectable()
export class SearchService {
  constructor(private readonly searchRepository: SearchRepository) {}

  private toVillageDto(
    v: Awaited<ReturnType<SearchRepository['findPublicVillages']>>[number],
  ): SearchVillageDto {
    return {
      id: v.id,
      name: v.name,
      slug: v.slug,
      province: v.province,
      region: v.region,
      craftType: v.craftType?.name ?? '',
      shortDescription: v.shortDescription ?? null,
      thumbnailUrl: v.thumbnailUrl ?? null,
      latitude: v.latitude !== null ? Number(v.latitude) : null,
      longitude: v.longitude !== null ? Number(v.longitude) : null,
      isVerified: v.isVerified,
    };
  }

  private toPostDto(
    p: Awaited<ReturnType<SearchRepository['findPublicPosts']>>[number],
  ): SearchPostDto {
    const visibleVillage =
      p.village &&
      p.village.deletedAt === null &&
      p.village.status === 'ACTIVE' &&
      p.village.isVerified
        ? p.village
        : null;

    return {
      id: p.id,
      title: p.title,
      villageId: visibleVillage?.id ?? null,
      villageName: visibleVillage?.name ?? null,
      villageSlug: visibleVillage?.slug ?? null,
      province: visibleVillage?.province ?? null,
      authorName: p.author.fullName,
      isVerified: p.isVerified,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    };
  }

  async getSuggestions(
    rawQuery?: string,
    limit = 8,
  ): Promise<SearchSuggestionItem[]> {
    const trimmed = (rawQuery ?? '').trim();
    if (trimmed.length < 2) {
      return [];
    }

    const normalizedQuery = normalizeVietnameseText(trimmed);
    const [villages, posts] = await Promise.all([
      this.searchRepository.findPublicVillages(),
      this.searchRepository.findPublicPosts(),
    ]);

    const villageSuggestions: SearchSuggestionItem[] = villages
      .filter((v) =>
        matchesKeyword(
          normalizedQuery,
          v.name,
          v.craftType?.name,
          v.province,
          v.shortDescription,
        ),
      )
      .map((v) => ({
        id: v.id,
        type: 'village' as const,
        title: v.name,
        subtitle: [v.craftType?.name, v.province].filter(Boolean).join(' • '),
        slug: v.slug,
        villageId: v.id,
      }));

    const postSuggestions: SearchSuggestionItem[] = posts
      .filter((p) =>
        matchesKeyword(
          normalizedQuery,
          p.title,
          p.village?.name,
          p.village?.province,
        ),
      )
      .map((p) => ({
        id: p.id,
        type: 'post' as const,
        title: p.title,
        subtitle: p.village?.name
          ? `Bài viết • ${p.village.name}`
          : `Bài viết • ${p.author.fullName}`,
        slug: p.id,
        villageId: p.villageId ?? undefined,
      }));

    return [...villageSuggestions, ...postSuggestions].slice(0, limit);
  }

  async search(rawQuery?: string): Promise<SearchResponseDto> {
    const trimmed = (rawQuery ?? '').trim();
    const normalizedQuery = normalizeVietnameseText(trimmed);

    const [allVillages, allPosts] = await Promise.all([
      this.searchRepository.findPublicVillages(),
      this.searchRepository.findPublicPosts(),
    ]);

    const matchedVillages = normalizedQuery
      ? allVillages
          .filter((v) =>
            matchesKeyword(
              normalizedQuery,
              v.name,
              v.craftType?.name,
              v.province,
              v.shortDescription,
            ),
          )
          .map((v) => this.toVillageDto(v))
      : allVillages.map((v) => this.toVillageDto(v));

    const matchedPosts = normalizedQuery
      ? allPosts
          .filter((p) =>
            matchesKeyword(
              normalizedQuery,
              p.title,
              p.village?.name,
              p.village?.province,
            ),
          )
          .map((p) => this.toPostDto(p))
      : allPosts.map((p) => this.toPostDto(p));

    const isEmpty = matchedVillages.length === 0 && matchedPosts.length === 0;

    const featuredVillages = isEmpty
      ? allVillages.slice(0, 4).map((v) => this.toVillageDto(v))
      : [];

    return {
      query: trimmed,
      villages: matchedVillages,
      posts: matchedPosts,
      isEmpty,
      featuredVillages,
    };
  }
}
