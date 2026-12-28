import { Injectable } from '@nestjs/common';
import { PostStatus, VerificationStatus, VillageStatus } from '@prisma/client';
import { BookmarkTargetType } from '../dto/toggle-bookmark.dto';
import { PrismaService } from '../../../database/prisma.service';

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
}
