import { Injectable } from '@nestjs/common';
import { PostStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

export type PostSortMode = 'latest' | 'popular';

export interface FindPublishedPostsOptions {
  villageId?: string;
  sort?: PostSortMode;
  page?: number;
  limit?: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_POST_INCLUDE = {
  author: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
      role: true,
      artisanProfile: {
        select: { verificationStatus: true },
      },
    },
  },
  village: {
    select: { id: true, name: true, slug: true, province: true, region: true },
  },
  media: {
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      mediaType: true,
      url: true,
      caption: true,
      sortOrder: true,
    },
  },
};

function mapPublicPost<
  T extends {
    author: {
      id: string;
      fullName: string;
      avatarUrl: string | null;
      role: string;
      artisanProfile: { verificationStatus: VerificationStatus } | null;
    };
  },
>(post: T) {
  return {
    ...post,
    author: {
      id: post.author.id,
      fullName: post.author.fullName,
      avatarUrl: post.author.avatarUrl,
      role: post.author.role,
      isVerifiedArtisan:
        post.author.artisanProfile?.verificationStatus ===
        VerificationStatus.APPROVED,
    },
  };
}

@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished(options: FindPublishedPostsOptions = {}) {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(50, Math.max(1, options.limit ?? 20));
    const skip = (page - 1) * limit;

    const where = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(options.villageId ? { villageId: options.villageId } : {}),
    };

    const items = await this.prisma.post.findMany({
      where,
      include: PUBLIC_POST_INCLUDE,
      orderBy: { publishedAt: 'desc' },
      skip,
      take: limit,
    });

    return items.map(mapPublicPost);
  }

  async findFeed(options: FindPublishedPostsOptions = {}) {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(50, Math.max(1, options.limit ?? 10));
    const skip = (page - 1) * limit;
    const sort: PostSortMode =
      options.sort === 'popular' ? 'popular' : 'latest';

    const where = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(options.villageId ? { villageId: options.villageId } : {}),
    };

    const total = await this.prisma.post.count({ where });

    if (sort === 'popular') {
      const allMatching = await this.prisma.post.findMany({
        where,
        include: PUBLIC_POST_INCLUDE,
        orderBy: [{ likesCount: 'desc' }, { publishedAt: 'desc' }],
      });

      const sorted = allMatching.sort((a, b) => {
        const scoreDiff =
          b.likesCount + b.commentsCount - (a.likesCount + a.commentsCount);
        if (scoreDiff !== 0) return scoreDiff;
        const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return timeB - timeA;
      });

      const paged = sorted.slice(skip, skip + limit).map(mapPublicPost);
      return {
        items: paged,
        meta: {
          page,
          limit,
          total,
          hasMore: skip + paged.length < total,
        },
      };
    }

    const rawItems = await this.prisma.post.findMany({
      where,
      include: PUBLIC_POST_INCLUDE,
      orderBy: { publishedAt: 'desc' },
      skip,
      take: limit,
    });

    const items = rawItems.map(mapPublicPost);
    return {
      items,
      meta: {
        page,
        limit,
        total,
        hasMore: skip + items.length < total,
      },
    };
  }

  async findPublishedById(postId: string) {
    if (!UUID_REGEX.test(postId)) {
      return null;
    }

    const post = await this.prisma.post.findFirst({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      include: PUBLIC_POST_INCLUDE,
    });

    return post ? mapPublicPost(post) : null;
  }
}
