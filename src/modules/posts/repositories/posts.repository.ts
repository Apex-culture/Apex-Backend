import { Injectable } from '@nestjs/common';
import { PostStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

export interface FindPublishedPostsOptions {
  villageId?: string;
  page?: number;
  limit?: number;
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
            region: true,
          },
        },
        media: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            mediaType: true,
            url: true,
            caption: true,
            sortOrder: true,
          },
        },
      },
      orderBy: { publishedAt: 'desc' },
      skip,
      take: limit,
    });

    return items.map((post) => ({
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
    }));
  }
}
