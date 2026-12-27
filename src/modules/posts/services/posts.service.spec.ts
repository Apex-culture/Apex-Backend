import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PostStatus, VerificationStatus } from '@prisma/client';
import { PostsService } from './posts.service';
import { PostsRepository } from '../repositories/posts.repository';
import { PrismaService } from '../../../database/prisma.service';

const VILLAGE_ID = '11111111-1111-4111-8111-111111111111';
const POST_ID_1 = '22222222-2222-4222-8222-222222222221';
const POST_ID_2 = '22222222-2222-4222-8222-222222222222';

function makeRawPost(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: POST_ID_1,
    title: 'Một buổi sáng chuốt gốm',
    content: 'Nội dung chi tiết trải nghiệm.',
    likesCount: 12,
    commentsCount: 3,
    sharesCount: 2,
    publishedAt: new Date('2026-12-20T08:00:00.000Z'),
    author: {
      id: 'user-1',
      fullName: 'Trần Văn Bảy',
      avatarUrl: 'https://example.com/avatar.jpg',
      role: 'ARTISAN',
      artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
    },
    village: {
      id: VILLAGE_ID,
      name: 'Làng gốm Thanh Hà',
      slug: 'lang-gom-thanh-ha',
      province: 'Quảng Nam',
      region: 'CENTRAL',
    },
    media: [],
    ...overrides,
  };
}

describe('PostsService & PostsRepository', () => {
  let service: PostsService;
  let repository: PostsRepository;
  let prisma: {
    post: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
    };
  };

  beforeEach(() => {
    txPostCreate = jest.fn();
    prisma = {
      post: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
      },
      $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
        fn({ post: { create: txPostCreate } }),
      ),
    };
    repository = new PostsRepository(prisma as unknown as PrismaService);
    service = new PostsService(repository);
  });

  it('filters published non-deleted posts by villageId and maps isVerifiedArtisan safely', async () => {
    prisma.post.findMany.mockResolvedValue([
      makeRawPost(),
      makeRawPost({
        id: POST_ID_2,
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
      }),
    ]);

    const result = await service.findPublished({
      villageId: VILLAGE_ID,
      page: 2,
      limit: 10,
    });

    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: PostStatus.PUBLISHED,
          deletedAt: null,
          villageId: VILLAGE_ID,
        },
        skip: 10,
        take: 10,
      }),
    );

    expect(result[0].author).toEqual({
      id: AUTHOR_ID,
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

  it('returns paginated feed sorted by popular score with hasMore meta', async () => {
    const lowScore = makeRawPost({
      id: POST_ID_1,
      likesCount: 2,
      commentsCount: 1,
    });
    const highScore = makeRawPost({
      id: POST_ID_2,
      likesCount: 20,
      commentsCount: 5,
    });
    prisma.post.count.mockResolvedValue(2);
    prisma.post.findMany.mockResolvedValue([lowScore, highScore]);

    const feed = await service.findFeed({ sort: 'popular', page: 1, limit: 1 });

    expect(feed.items).toHaveLength(1);
    expect(feed.items[0].id).toBe(POST_ID_2);
    expect(feed.meta).toEqual({ page: 1, limit: 1, total: 2, hasMore: true });
  });

  it('throws BadRequestException when sort query is invalid', () => {
    expect(() => service.findFeed({ sort: 'random' })).toThrow(
      BadRequestException,
    );
  });

  it('returns published post detail by UUID', async () => {
    prisma.post.findFirst.mockResolvedValue(
      makeRawPost({
        likes: [{ id: 'like-1' }],
        bookmarks: [{ id: 'bookmark-1' }],
      }),
    );

    const post = await service.findPublishedById(POST_ID_1, 'user-1');

    expect(prisma.post.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: POST_ID_1,
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
        include: expect.objectContaining({
          likes: { where: { userId: 'user-1' }, select: { id: true } },
          bookmarks: { where: { userId: 'user-1' }, select: { id: true } },
        }),
      }),
    );
    expect(post.id).toBe(POST_ID_1);
    expect(post.author.isVerifiedArtisan).toBe(true);
    expect(post).toMatchObject({
      likes_count: 12,
      comments_count: 3,
      is_liked: true,
      is_bookmarked: true,
    });
    expect(post).not.toHaveProperty('likes');
    expect(post).not.toHaveProperty('bookmarks');
  });

  it('throws NotFoundException for missing, private, or non-UUID post id', async () => {
    prisma.post.findFirst.mockResolvedValue(null);

    await expect(service.findPublishedById(POST_ID_1)).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.findPublishedById('not-a-uuid')).rejects.toThrow(
      NotFoundException,
    );
  });
});
