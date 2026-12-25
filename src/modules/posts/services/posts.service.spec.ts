import { PostStatus, VerificationStatus } from '@prisma/client';
import { PostsService } from './posts.service';
import { PostsRepository } from '../repositories/posts.repository';
import { PrismaService } from '../../../database/prisma.service';

describe('PostsService & PostsRepository', () => {
  let service: PostsService;
  let repository: PostsRepository;
  let prisma: { post: { findMany: jest.Mock } };

  beforeEach(() => {
    prisma = {
      post: {
        findMany: jest.fn(),
      },
    };
    repository = new PostsRepository(prisma as unknown as PrismaService);
    service = new PostsService(repository);
  });

  it('filters published non-deleted posts by villageId and maps isVerifiedArtisan safely', async () => {
    const villageId = '11111111-1111-4111-8111-111111111111';
    prisma.post.findMany.mockResolvedValue([
      {
        id: 'post-1',
        title: 'Một buổi sáng chuốt gốm',
        likesCount: 12,
        commentsCount: 3,
        author: {
          id: 'user-1',
          fullName: 'Trần Văn Bảy',
          avatarUrl: 'https://example.com/avatar.jpg',
          role: 'ARTISAN',
          artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
        },
        village: {
          id: villageId,
          name: 'Làng gốm Thanh Hà',
          slug: 'lang-gom-thanh-ha',
          province: 'Quảng Nam',
          region: 'CENTRAL',
        },
        media: [],
      },
      {
        id: 'post-2',
        title: 'Check-in cuối tuần',
        likesCount: 5,
        commentsCount: 1,
        author: {
          id: 'user-2',
          fullName: 'Nguyễn Minh Anh',
          avatarUrl: null,
          role: 'MEMBER',
          artisanProfile: null,
        },
        village: {
          id: villageId,
          name: 'Làng gốm Thanh Hà',
          slug: 'lang-gom-thanh-ha',
          province: 'Quảng Nam',
          region: 'CENTRAL',
        },
        media: [],
      },
    ]);

    const result = await service.findPublished({
      villageId,
      page: 2,
      limit: 10,
    });

    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: PostStatus.PUBLISHED,
          deletedAt: null,
          villageId,
        },
        skip: 10,
        take: 10,
      }),
    );

    expect(result[0].author).toEqual({
      id: 'user-1',
      fullName: 'Trần Văn Bảy',
      avatarUrl: 'https://example.com/avatar.jpg',
      role: 'ARTISAN',
      isVerifiedArtisan: true,
    });
    expect(result[1].author.isVerifiedArtisan).toBe(false);
    expect(result[0].author).not.toHaveProperty('email');
    expect(result[0].author).not.toHaveProperty('phoneNumber');
    expect(result[0].author).not.toHaveProperty('artisanProfile');
  });

  it('clamps invalid page and limit values safely', async () => {
    prisma.post.findMany.mockResolvedValue([]);

    await service.findPublished({ page: -3, limit: 999 });

    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
        skip: 0,
        take: 50,
      }),
    );
  });
});
