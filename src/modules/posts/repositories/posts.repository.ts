import { Injectable } from '@nestjs/common';
import {
  MediaType,
  PostStatus,
  Region,
  VerificationStatus,
  VillageStatus,
} from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

export type PostSortMode = 'latest' | 'popular';

export interface FindPublishedPostsOptions {
  villageId?: string;
  sort?: PostSortMode;
  page?: number;
  limit?: number;
  userId?: string;
}

export interface CreatePostPersistenceInput {
  authorId: string;
  status: PostStatus;
  title: string;
  content: string;
  villageId: string | null;
  proposedVillageName: string | null;
  proposedVillageProvince: string | null;
  proposedVillageRegion: Region | null;
  publishedAt: Date | null;
  media: Array<{
    mediaType: MediaType;
    url: string;
    caption: string | null;
    sortOrder: number;
  }>;
  evidences: Array<{
    title: string;
    sourceUrl: string | null;
    imageUrl: string | null;
    artisanInterviewed: string | null;
    description: string | null;
  }>;
}

export interface UpdatePostPersistenceInput {
  postId: string;
  title?: string;
  content?: string;
  status?: PostStatus;
  villageId?: string | null;
  proposedVillageName?: string | null;
  proposedVillageProvince?: string | null;
  proposedVillageRegion?: Region | null;
  isEdited?: boolean;
  editedAt?: Date | null;
  publishedAt?: Date | null;
  media?: Array<{
    mediaType: MediaType;
    url: string;
    caption: string | null;
    sortOrder: number;
  }>;
  evidences?: Array<{
    title: string;
    sourceUrl: string | null;
    imageUrl: string | null;
    artisanInterviewed: string | null;
    description: string | null;
  }>;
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

const CREATED_POST_INCLUDE = {
  ...PUBLIC_POST_INCLUDE,
  evidences: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      title: true,
      sourceUrl: true,
      imageUrl: true,
      artisanInterviewed: true,
      description: true,
      createdAt: true,
    },
  },
};

function publicPostInclude(userId?: string) {
  return {
    ...PUBLIC_POST_INCLUDE,
    ...(userId
      ? {
          likes: { where: { userId }, select: { id: true } },
          bookmarks: { where: { userId }, select: { id: true } },
        }
      : {}),
  };
}

function mapPublicPost<
  T extends {
    likesCount: number;
    commentsCount: number;
    author: {
      id: string;
      fullName: string;
      avatarUrl: string | null;
      role: string;
      artisanProfile: { verificationStatus: VerificationStatus } | null;
    };
    likes?: { id: string }[];
    bookmarks?: { id: string }[];
  },
>(post: T) {
  const { likes, bookmarks, ...publicPost } = post;
  return {
    ...publicPost,
    author: {
      id: post.author.id,
      fullName: post.author.fullName,
      avatarUrl: post.author.avatarUrl,
      role: post.author.role,
      isVerifiedArtisan:
        post.author.artisanProfile?.verificationStatus ===
        VerificationStatus.APPROVED,
    },
    likes_count: post.likesCount,
    comments_count: post.commentsCount,
    shares_count: (post as { sharesCount?: number }).sharesCount ?? 0,
    is_liked: Boolean(likes?.length),
    is_bookmarked: Boolean(bookmarks?.length),
    isLiked: Boolean(likes?.length),
    isBookmarked: Boolean(bookmarks?.length),
  };
}

@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAuthorForCreate(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        role: true,
        isActive: true,
        artisanProfile: {
          select: { verificationStatus: true },
        },
      },
    });
  }

  findActiveVillageById(villageId: string) {
    if (!UUID_REGEX.test(villageId)) {
      return Promise.resolve(null);
    }

    return this.prisma.craftVillage.findFirst({
      where: {
        id: villageId,
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      select: { id: true, name: true, slug: true },
    });
  }

  async createPostWithRelations(input: CreatePostPersistenceInput) {
    const created = await this.prisma.$transaction(async (tx) => {
      return tx.post.create({
        data: {
          authorId: input.authorId,
          status: input.status,
          title: input.title,
          content: input.content,
          villageId: input.villageId,
          proposedVillageName: input.proposedVillageName,
          proposedVillageProvince: input.proposedVillageProvince,
          proposedVillageRegion: input.proposedVillageRegion,
          isVerified: false,
          publishedAt: input.publishedAt,
          ...(input.media.length > 0
            ? {
                media: {
                  create: input.media,
                },
              }
            : {}),
          ...(input.evidences.length > 0
            ? {
                evidences: {
                  create: input.evidences,
                },
              }
            : {}),
        },
        include: CREATED_POST_INCLUDE,
      });
    });

    const mapped = mapPublicPost(created);
    return {
      ...mapped,
      priorityModeration: mapped.author.isVerifiedArtisan,
    };
  }

  findOwnedPostById(postId: string) {
    if (!UUID_REGEX.test(postId)) {
      return Promise.resolve(null);
    }

    return this.prisma.post.findFirst({
      where: { id: postId, deletedAt: null },
      select: {
        id: true,
        authorId: true,
        status: true,
        title: true,
        content: true,
        villageId: true,
        proposedVillageName: true,
        proposedVillageProvince: true,
        proposedVillageRegion: true,
        isEdited: true,
        editedAt: true,
        publishedAt: true,
        rejectionOrHideReason: true,
      },
    });
  }

  async updatePostWithRelations(input: UpdatePostPersistenceInput) {
    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.media !== undefined) {
        await tx.postMedia.deleteMany({ where: { postId: input.postId } });
      }
      if (input.evidences !== undefined) {
        await tx.postEvidence.deleteMany({ where: { postId: input.postId } });
      }

      return tx.post.update({
        where: { id: input.postId },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.content !== undefined ? { content: input.content } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.villageId !== undefined
            ? { villageId: input.villageId }
            : {}),
          ...(input.proposedVillageName !== undefined
            ? { proposedVillageName: input.proposedVillageName }
            : {}),
          ...(input.proposedVillageProvince !== undefined
            ? { proposedVillageProvince: input.proposedVillageProvince }
            : {}),
          ...(input.proposedVillageRegion !== undefined
            ? { proposedVillageRegion: input.proposedVillageRegion }
            : {}),
          ...(input.isEdited !== undefined ? { isEdited: input.isEdited } : {}),
          ...(input.editedAt !== undefined ? { editedAt: input.editedAt } : {}),
          ...(input.publishedAt !== undefined
            ? { publishedAt: input.publishedAt }
            : {}),
          ...(input.media !== undefined && input.media.length > 0
            ? { media: { create: input.media } }
            : {}),
          ...(input.evidences !== undefined && input.evidences.length > 0
            ? { evidences: { create: input.evidences } }
            : {}),
        },
        include: CREATED_POST_INCLUDE,
      });
    });

    return mapPublicPost(updated);
  }

  softDeletePost(postId: string) {
    return this.prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }

  async findPublished(options: FindPublishedPostsOptions | string = {}) {
    const normalized =
      typeof options === 'string' ? { userId: options } : options;
    const page = Math.max(1, normalized.page ?? 1);
    const limit = Math.min(50, Math.max(1, normalized.limit ?? 20));
    const skip = (page - 1) * limit;

    const items = await this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        deletedAt: null,
        ...(normalized.villageId ? { villageId: normalized.villageId } : {}),
      },
      include: publicPostInclude(normalized.userId),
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
        include: publicPostInclude(options.userId),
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

      const items = sorted.slice(skip, skip + limit).map(mapPublicPost);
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

    const rawItems = await this.prisma.post.findMany({
      where,
      include: publicPostInclude(options.userId),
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

  async findPublishedById(postId: string, userId?: string) {
    if (!UUID_REGEX.test(postId)) {
      return null;
    }

    const post = await this.prisma.post.findFirst({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      include: publicPostInclude(userId),
    });

    return post ? mapPublicPost(post) : null;
  }
}
