import { Injectable } from '@nestjs/common';
import {
  PostStatus,
  ShareType,
  VerificationStatus,
  VillageStatus,
} from '@prisma/client';
import { BookmarkTargetType } from '../dto/toggle-bookmark.dto';
import { PrismaService } from '../../../database/prisma.service';

const SHARED_POST_SELECT = {
  id: true,
  title: true,
  content: true,
  isVerified: true,
  likesCount: true,
  commentsCount: true,
  sharesCount: true,
  publishedAt: true,
  createdAt: true,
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
    select: {
      id: true,
      name: true,
      slug: true,
      province: true,
      region: true,
    },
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
} as const;

@Injectable()
export class InteractionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  getUserSavedVillages(userId: string) {
    return this.prisma.savedVillage.findMany({
      where: { userId },
      include: { village: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  togglePostLike(userId: string, postId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM posts WHERE id = ${postId}::uuid FOR UPDATE
      `;
      const post = await transaction.post.findFirst({
        where: {
          id: postId,
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!post) return null;

      const existing = await transaction.postLike.findUnique({
        where: { postId_userId: { postId, userId } },
      });

      if (existing) {
        await transaction.postLike.delete({ where: { id: existing.id } });
        await transaction.post.updateMany({
          where: { id: postId, likesCount: { gt: 0 } },
          data: { likesCount: { decrement: 1 } },
        });
        const updatedPost = await transaction.post.findUnique({
          where: { id: postId },
          select: { likesCount: true },
        });
        return {
          postId,
          isLiked: false,
          likesCount: updatedPost?.likesCount ?? 0,
        };
      }

      await transaction.postLike.create({ data: { postId, userId } });
      const updatedPost = await transaction.post.update({
        where: { id: postId },
        data: { likesCount: { increment: 1 } },
        select: { likesCount: true },
      });
      return { postId, isLiked: true, likesCount: updatedPost.likesCount };
    });
  }

  toggleBookmark(
    userId: string,
    targetType: BookmarkTargetType,
    targetId: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      if (targetType === BookmarkTargetType.POST) {
        await transaction.$queryRaw<{ id: string }[]>`
          SELECT id FROM posts WHERE id = ${targetId}::uuid FOR UPDATE
        `;
        const post = await transaction.post.findFirst({
          where: {
            id: targetId,
            status: PostStatus.PUBLISHED,
            deletedAt: null,
          },
          select: { id: true },
        });
        if (!post) return null;

        const existing = await transaction.postBookmark.findUnique({
          where: { postId_userId: { postId: targetId, userId } },
          select: { id: true },
        });
        if (existing) {
          await transaction.postBookmark.delete({ where: { id: existing.id } });
          return false;
        }
        await transaction.postBookmark.create({
          data: { postId: targetId, userId },
        });
        return true;
      }

      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM craft_villages WHERE id = ${targetId}::uuid FOR UPDATE
      `;
      const village = await transaction.craftVillage.findFirst({
        where: {
          id: targetId,
          status: VillageStatus.ACTIVE,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!village) return null;

      const existing = await transaction.savedVillage.findUnique({
        where: { villageId_userId: { villageId: targetId, userId } },
        select: { id: true },
      });
      if (existing) {
        await transaction.savedVillage.delete({ where: { id: existing.id } });
        return false;
      }
      await transaction.savedVillage.create({
        data: { villageId: targetId, userId },
      });
      return true;
    });
  }

  async getBookmarks(
    userId: string,
    type: BookmarkTargetType | undefined,
    page: number,
    limit: number,
  ) {
    const [posts, villages, postCount, villageCount] = await Promise.all([
      type === BookmarkTargetType.CRAFT_VILLAGE
        ? []
        : this.prisma.postBookmark.findMany({
            where: {
              userId,
              post: {
                status: PostStatus.PUBLISHED,
                deletedAt: null,
              },
            },
            include: {
              post: {
                include: {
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
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                      province: true,
                    },
                  },
                  media: { orderBy: { sortOrder: 'asc' } },
                  likes: { where: { userId }, select: { id: true } },
                  bookmarks: { where: { userId }, select: { id: true } },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            take: page * limit,
          }),
      type === BookmarkTargetType.POST
        ? []
        : this.prisma.savedVillage.findMany({
            where: {
              userId,
              village: { status: VillageStatus.ACTIVE, deletedAt: null },
            },
            include: { village: { include: { craftType: true } } },
            orderBy: { createdAt: 'desc' },
            take: page * limit,
          }),
      this.prisma.postBookmark.count({
        where: {
          userId,
          post: { status: PostStatus.PUBLISHED, deletedAt: null },
        },
      }),
      this.prisma.savedVillage.count({
        where: {
          userId,
          village: { status: VillageStatus.ACTIVE, deletedAt: null },
        },
      }),
    ]);

    const items = [
      ...posts.map((bookmark) => {
        const { likes, bookmarks, ...post } = bookmark.post;
        const isLiked = Boolean(likes.length);
        const isBookmarked = Boolean(bookmarks.length);
        const mappedAuthor = post.author
          ? (() => {
              const { artisanProfile, ...author } = post.author;
              return {
                ...author,
                isVerifiedArtisan:
                  artisanProfile?.verificationStatus ===
                  VerificationStatus.APPROVED,
              };
            })()
          : undefined;
        return {
          targetType: BookmarkTargetType.POST,
          targetId: bookmark.postId,
          createdAt: bookmark.createdAt,
          post: {
            ...post,
            ...(mappedAuthor ? { author: mappedAuthor } : {}),
            likes_count: post.likesCount,
            comments_count: post.commentsCount,
            is_liked: isLiked,
            is_bookmarked: isBookmarked,
            isLiked,
            isBookmarked,
          },
        };
      }),
      ...villages.map((bookmark) => ({
        targetType: BookmarkTargetType.CRAFT_VILLAGE,
        targetId: bookmark.villageId,
        createdAt: bookmark.createdAt,
        village: bookmark.village,
      })),
    ].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );
    const filteredItems =
      type === undefined
        ? items
        : items.filter((item) => item.targetType === type);
    const start = (page - 1) * limit;

    return {
      items: filteredItems.slice(start, start + limit),
      counts: { posts: postCount, villages: villageCount },
      page,
      limit,
      total:
        type === BookmarkTargetType.POST
          ? postCount
          : type === BookmarkTargetType.CRAFT_VILLAGE
            ? villageCount
            : postCount + villageCount,
      hasMore:
        start + limit <
        (type === BookmarkTargetType.POST
          ? postCount
          : type === BookmarkTargetType.CRAFT_VILLAGE
            ? villageCount
            : postCount + villageCount),
    };
  }

  async toggleSavedVillage(userId: string, villageId: string) {
    const village = await this.prisma.craftVillage.findFirst({
      where: {
        id: villageId,
        status: VillageStatus.ACTIVE,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!village) {
      return null;
    }

    const existing = await this.prisma.savedVillage.findUnique({
      where: {
        villageId_userId: { villageId, userId },
      },
      select: { id: true },
    });

    if (existing) {
      await this.prisma.savedVillage.delete({ where: { id: existing.id } });
      return { villageId, isSaved: false };
    }

    await this.prisma.savedVillage.create({
      data: { userId, villageId },
    });
    return { villageId, isSaved: true };
  }

  sharePostToProfile(userId: string, postId: string, caption?: string | null) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM posts WHERE id = ${postId}::uuid FOR UPDATE
      `;
      const post = await transaction.post.findFirst({
        where: {
          id: postId,
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!post) return null;

      const updatedPost = await transaction.post.update({
        where: { id: postId },
        data: { sharesCount: { increment: 1 } },
        select: { sharesCount: true },
      });

      const createdShare = await transaction.postShare.create({
        data: {
          postId,
          userId,
          shareType: ShareType.ACCOUNT,
          caption: caption || null,
        },
        include: {
          post: {
            select: SHARED_POST_SELECT,
          },
        },
      });

      const { artisanProfile, ...author } = createdShare.post.author;
      return {
        share: {
          id: createdShare.id,
          postId: createdShare.postId,
          shareType: createdShare.shareType,
          caption: createdShare.caption,
          createdAt: createdShare.createdAt,
          post: {
            ...createdShare.post,
            sharesCount: updatedPost.sharesCount,
            shares_count: updatedPost.sharesCount,
            likes_count: createdShare.post.likesCount,
            comments_count: createdShare.post.commentsCount,
            author: {
              ...author,
              isVerifiedArtisan:
                artisanProfile?.verificationStatus ===
                VerificationStatus.APPROVED,
            },
          },
        },
        postId,
        sharesCount: updatedPost.sharesCount,
      };
    });
  }

  deletePostShare(userId: string, shareId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const existing = await transaction.postShare.findFirst({
        where: {
          id: shareId,
          userId,
          shareType: ShareType.ACCOUNT,
        },
        select: { id: true, postId: true },
      });
      if (!existing) return null;

      await transaction.postShare.delete({ where: { id: existing.id } });
      await transaction.post.updateMany({
        where: { id: existing.postId, sharesCount: { gt: 0 } },
        data: { sharesCount: { decrement: 1 } },
      });
      const updatedPost = await transaction.post.findUnique({
        where: { id: existing.postId },
        select: { sharesCount: true },
      });

      return {
        deletedShareId: existing.id,
        postId: existing.postId,
        sharesCount: updatedPost?.sharesCount ?? 0,
      };
    });
  }
}
