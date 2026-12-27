import { Injectable } from '@nestjs/common';
import { PostStatus, VillageStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class SearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Fetches only publicly visible & verified craft villages (publishGuard).
   */
  findPublicVillages() {
    return this.prisma.craftVillage.findMany({
      where: {
        status: VillageStatus.ACTIVE,
        isVerified: true,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        province: true,
        region: true,
        shortDescription: true,
        thumbnailUrl: true,
        latitude: true,
        longitude: true,
        isVerified: true,
        viewCount: true,
        craftType: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: [{ viewCount: 'desc' }, { name: 'asc' }],
    });
  }

  /**
   * Fetches only published community posts from active authors (Decree 13/2023 compliant projection).
   */
  findPublicPosts() {
    return this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        deletedAt: null,
        author: {
          isActive: true,
          deletedAt: null,
        },
      },
      select: {
        id: true,
        title: true,
        status: true,
        isVerified: true,
        publishedAt: true,
        villageId: true,
        village: {
          select: {
            id: true,
            name: true,
            slug: true,
            province: true,
            status: true,
            isVerified: true,
            deletedAt: true,
          },
        },
        author: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
