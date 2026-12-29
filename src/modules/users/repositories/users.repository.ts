import { Injectable } from '@nestjs/common';
import { PostStatus, ShareType, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { UpdateUserDto } from '../dto/update-user.dto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PROFILE_SELECT = {
  id: true,
  email: true,
  phoneNumber: true,
  fullName: true,
  role: true,
  avatarUrl: true,
  coverUrl: true,
  bio: true,
  isActive: true,
  createdAt: true,
  artisanProfile: {
    select: {
      verificationStatus: true,
      craftName: true,
      craftType: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
} as const;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
      },
      take: 20,
    });
  }

  findProfileById(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: PROFILE_SELECT,
    });
  }

  findByIdWithAuth(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });
  }

  findByEmailExcludingUser(email: string, excludeUserId: string) {
    return this.prisma.user.findFirst({
      where: {
        email,
        id: { not: excludeUserId },
        deletedAt: null,
      },
      select: { id: true },
    });
  }

  updateProfile(
    userId: string,
    data: Pick<
      UpdateUserDto,
      'fullName' | 'email' | 'phoneNumber' | 'avatarUrl' | 'coverUrl' | 'bio'
    > & { passwordHash?: string },
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phoneNumber !== undefined
          ? { phoneNumber: data.phoneNumber }
          : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
        ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.passwordHash !== undefined
          ? { passwordHash: data.passwordHash }
          : {}),
      },
      select: PROFILE_SELECT,
    });
  }

  findMyPosts(userId: string, status?: PostStatus) {
    return this.prisma.post.findMany({
      where: {
        authorId: userId,
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        content: true,
        status: true,
        isVerified: true,
        isEdited: true,
        editedAt: true,
        likesCount: true,
        commentsCount: true,
        sharesCount: true,
        rejectionOrHideReason: true,
        proposedVillageName: true,
        proposedVillageProvince: true,
        proposedVillageRegion: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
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
          select: {
            id: true,
            mediaType: true,
            url: true,
            caption: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  findMyPostById(userId: string, postId: string) {
    if (!UUID_REGEX.test(postId)) {
      return Promise.resolve(null);
    }

    return this.prisma.post.findFirst({
      where: { id: postId, authorId: userId, deletedAt: null },
      select: {
        id: true,
        authorId: true,
        title: true,
        content: true,
        status: true,
        isVerified: true,
        isEdited: true,
        editedAt: true,
        likesCount: true,
        commentsCount: true,
        sharesCount: true,
        rejectionOrHideReason: true,
        villageId: true,
        proposedVillageName: true,
        proposedVillageProvince: true,
        proposedVillageRegion: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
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
          select: {
            id: true,
            mediaType: true,
            url: true,
            caption: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
        evidences: {
          select: {
            id: true,
            title: true,
            sourceUrl: true,
            imageUrl: true,
            artisanInterviewed: true,
            description: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async findMySaved(userId: string) {
    const [savedVillages, postBookmarks] = await Promise.all([
      this.prisma.savedVillage.findMany({
        where: {
          userId,
          village: { deletedAt: null },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          createdAt: true,
          village: {
            select: {
              id: true,
              name: true,
              slug: true,
              province: true,
              region: true,
              thumbnailUrl: true,
              isVerified: true,
            },
          },
        },
      }),
      this.prisma.postBookmark.findMany({
        where: {
          userId,
          post: { deletedAt: null, status: 'PUBLISHED' },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          createdAt: true,
          post: {
            select: {
              id: true,
              title: true,
              likesCount: true,
              commentsCount: true,
              author: {
                select: {
                  id: true,
                  fullName: true,
                  avatarUrl: true,
                  role: true,
                },
              },
              village: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      villages: savedVillages.map((item) => ({
        savedId: item.id,
        savedAt: item.createdAt,
        ...item.village,
      })),
      posts: postBookmarks.map((item) => ({
        bookmarkId: item.id,
        savedAt: item.createdAt,
        ...item.post,
      })),
    };
  }

  async findMyShares(userId: string) {
    const shares = await this.prisma.postShare.findMany({
      where: {
        userId,
        shareType: ShareType.ACCOUNT,
        post: {
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        postId: true,
        shareType: true,
        caption: true,
        createdAt: true,
        post: {
          select: {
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
              select: {
                id: true,
                mediaType: true,
                url: true,
                caption: true,
                sortOrder: true,
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });

    return shares.map((item) => {
      const { artisanProfile, ...author } = item.post.author;
      return {
        id: item.id,
        postId: item.postId,
        shareType: item.shareType,
        caption: item.caption,
        createdAt: item.createdAt,
        post: {
          ...item.post,
          author: {
            ...author,
            isVerifiedArtisan:
              artisanProfile?.verificationStatus ===
              VerificationStatus.APPROVED,
          },
        },
      };
    });
  }
}
