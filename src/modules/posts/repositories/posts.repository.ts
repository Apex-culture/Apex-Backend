import { Injectable } from '@nestjs/common';
import { PostStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished(userId?: string) {
    const posts = await this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      include: {
        author: {
          select: { id: true, fullName: true, avatarUrl: true, role: true },
        },
        village: {
          select: { id: true, name: true, slug: true, province: true },
        },
        media: { orderBy: { sortOrder: 'asc' } },
        ...(userId
          ? {
              likes: {
                where: { userId },
                select: { id: true },
              },
              bookmarks: {
                where: { userId },
                select: { id: true },
              },
            }
          : {}),
      },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });

    return posts.map((post) => {
      const { likes, bookmarks, ...publicPost } = post;
      return {
        ...publicPost,
        likes_count: post.likesCount,
        comments_count: post.commentsCount,
        is_liked: Boolean(likes?.length),
        is_bookmarked: Boolean(bookmarks?.length),
      };
    });
  }

  async findPublishedById(postId: string, userId?: string) {
    const post = await this.prisma.post.findFirst({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      include: {
        author: {
          select: { id: true, fullName: true, avatarUrl: true, role: true },
        },
        village: {
          select: { id: true, name: true, slug: true, province: true },
        },
        media: { orderBy: { sortOrder: 'asc' } },
        ...(userId
          ? {
              likes: {
                where: { userId },
                select: { id: true },
              },
              bookmarks: {
                where: { userId },
                select: { id: true },
              },
            }
          : {}),
      },
    });
    if (!post) return null;

    const { likes, bookmarks, ...publicPost } = post;
    return {
      ...publicPost,
      likes_count: post.likesCount,
      comments_count: post.commentsCount,
      is_liked: Boolean(likes?.length),
      is_bookmarked: Boolean(bookmarks?.length),
    };
  }
}
