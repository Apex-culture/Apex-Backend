import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  MediaType,
  PostStatus,
  Region,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { PostsService } from './posts.service';
import { PostsRepository } from '../repositories/posts.repository';
import { PrismaService } from '../../../database/prisma.service';

const VILLAGE_ID = '11111111-1111-4111-8111-111111111111';
const POST_ID_1 = '22222222-2222-4222-8222-222222222221';
const POST_ID_2 = '22222222-2222-4222-8222-222222222222';
const AUTHOR_ID = '33333333-3333-4333-8333-333333333331';

function makeRawPost(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: POST_ID_1,
    title: 'Một buổi sáng chuốt gốm',
    content: 'Nội dung chi tiết trải nghiệm làm gốm truyền thống.',
    status: PostStatus.PUBLISHED,
    likesCount: 12,
    commentsCount: 3,
    sharesCount: 2,
    publishedAt: new Date('2026-12-20T08:00:00.000Z'),
    author: {
      id: AUTHOR_ID,
      fullName: 'Trần Văn Bảy',
      avatarUrl: 'https://example.com/avatar.jpg',
      role: UserRole.ARTISAN,
      artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
    },
    village: {
      id: VILLAGE_ID,
      name: 'Làng gốm Thanh Hà',
      slug: 'lang-gom-thanh-ha',
      province: 'Quảng Nam',
      region: Region.CENTRAL,
    },
    media: [],
    evidences: [],
    ...overrides,
  };
}

describe('PostsService & PostsRepository', () => {
  let service: PostsService;
  let repository: PostsRepository;
  let txPostCreate: jest.Mock;
  let prisma: {
    post: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
    };
    user: {
      findFirst: jest.Mock;
    };
    craftVillage: {
      findFirst: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    txPostCreate = jest.fn();
    prisma = {
      post: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
      },
      user: {
        findFirst: jest.fn(),
      },
      craftVillage: {
        findFirst: jest.fn(),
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
    prisma.post.findFirst.mockResolvedValue(makeRawPost());

    const post = await service.findPublishedById(POST_ID_1);

    expect(prisma.post.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: POST_ID_1,
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
      }),
    );
    expect(post.id).toBe(POST_ID_1);
    expect(post.author.isVerifiedArtisan).toBe(true);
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

  describe('createPost (AV-16)', () => {
    it('allows verified Artisan to create a PUBLISHED post with existing village, media, and evidence', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.ARTISAN,
        isActive: true,
        artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
      });
      prisma.craftVillage.findFirst.mockResolvedValue({
        id: VILLAGE_ID,
        name: 'Làng gốm Thanh Hà',
        slug: 'lang-gom-thanh-ha',
      });
      txPostCreate.mockResolvedValue(
        makeRawPost({
          media: [
            {
              id: 'm1',
              mediaType: MediaType.IMAGE,
              url: '/uploads/abc.jpg',
              caption: 'Lò gốm',
              sortOrder: 0,
            },
          ],
          evidences: [
            {
              id: 'e1',
              title: 'Phỏng vấn nghệ nhân Trần Văn Bảy',
              sourceUrl: 'https://hoianheritage.net/thanh-ha',
              imageUrl: '/uploads/proof.jpg',
              artisanInterviewed: 'Trần Văn Bảy',
              description: 'Chụp tại xưởng',
              createdAt: new Date(),
            },
          ],
        }),
      );

      const created = await service.createPost(AUTHOR_ID, {
        status: PostStatus.PUBLISHED,
        villageId: VILLAGE_ID,
        title: 'Một buổi sáng chuốt gốm tại Thanh Hà',
        content:
          'Trải nghiệm thực tế chuốt gốm và nghe nghệ nhân chia sẻ quy trình nung truyền thống.',
        media: [
          {
            mediaType: MediaType.IMAGE,
            url: '/uploads/abc.jpg',
            caption: 'Lò gốm',
            sortOrder: 0,
          },
        ],
        evidences: [
          {
            title: 'Phỏng vấn nghệ nhân Trần Văn Bảy',
            sourceUrl: 'https://hoianheritage.net/thanh-ha',
            imageUrl: '/uploads/proof.jpg',
            artisanInterviewed: 'Trần Văn Bảy',
            description: 'Chụp tại xưởng',
          },
        ],
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(txPostCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            authorId: AUTHOR_ID,
            status: PostStatus.PUBLISHED,
            villageId: VILLAGE_ID,
            isVerified: false,
            proposedVillageName: null,
          }),
        }),
      );
      expect(created.priorityModeration).toBe(true);
      expect(created.evidences).toHaveLength(1);
    });

    it('allows Member to propose a new craft village with region and saves PRIVATE draft with minimal fields', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.MEMBER,
        isActive: true,
        artisanProfile: null,
      });
      txPostCreate.mockResolvedValue(
        makeRawPost({
          status: PostStatus.PRIVATE,
          publishedAt: null,
          village: null,
          author: {
            id: AUTHOR_ID,
            fullName: 'Nguyễn Minh Anh',
            avatarUrl: null,
            role: UserRole.MEMBER,
            artisanProfile: null,
          },
        }),
      );

      const created = await service.createPost(AUTHOR_ID, {
        status: PostStatus.PRIVATE,
        proposedVillageName: 'Làng đan lát Tăng Tiến',
        proposedVillageProvince: 'Bắc Giang',
        proposedVillageRegion: Region.NORTH,
        title: 'Bản nháp Tăng Tiến',
      });

      expect(txPostCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: PostStatus.PRIVATE,
            villageId: null,
            proposedVillageName: 'Làng đan lát Tăng Tiến',
            proposedVillageRegion: Region.NORTH,
            publishedAt: null,
          }),
        }),
      );
      expect(created.priorityModeration).toBe(false);
    });

    it('rejects locked or missing author with ForbiddenException', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.MEMBER,
        isActive: false,
        artisanProfile: null,
      });

      await expect(
        service.createPost(AUTHOR_ID, {
          title: 'Tiêu đề hợp lệ',
          content: 'Nội dung đủ dài để kiểm tra đăng bài viết mới.',
          villageId: VILLAGE_ID,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects specifying both existing villageId and proposedVillageName', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.MEMBER,
        isActive: true,
        artisanProfile: null,
      });

      await expect(
        service.createPost(AUTHOR_ID, {
          status: PostStatus.PUBLISHED,
          villageId: VILLAGE_ID,
          proposedVillageName: 'Làng mới',
          proposedVillageRegion: Region.SOUTH,
          title: 'Tiêu đề hợp lệ',
          content: 'Nội dung đủ dài để kiểm tra đăng bài viết mới.',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects unsafe javascript: URLs in media and evidence', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.MEMBER,
        isActive: true,
        artisanProfile: null,
      });
      prisma.craftVillage.findFirst.mockResolvedValue({
        id: VILLAGE_ID,
        name: 'Làng gốm Thanh Hà',
        slug: 'lang-gom-thanh-ha',
      });

      await expect(
        service.createPost(AUTHOR_ID, {
          status: PostStatus.PUBLISHED,
          villageId: VILLAGE_ID,
          title: 'Tiêu đề hợp lệ',
          content: 'Nội dung đủ dài để kiểm tra đăng bài viết mới.',
          evidences: [
            {
              title: 'Nguồn lỗi XSS',
              sourceUrl: 'javascript:alert(1)',
            },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates uploaded media MIME types and size limits', () => {
      const valid = service.processUploadedMedia(
        {
          filename: 'abc-123.jpg',
          mimetype: 'image/jpeg',
          size: 1024 * 1024,
          path: 'uploads/abc-123.jpg',
        },
        'http://localhost:3000',
      );
      expect(valid).toEqual({
        url: 'http://localhost:3000/uploads/abc-123.jpg',
        relativeUrl: '/uploads/abc-123.jpg',
        mediaType: MediaType.IMAGE,
        mimeType: 'image/jpeg',
        size: 1024 * 1024,
      });

      expect(() =>
        service.processUploadedMedia(
          {
            filename: 'bad.exe',
            mimetype: 'application/x-msdownload',
            size: 100,
            path: 'uploads/nonexistent-bad.exe',
          },
          'http://localhost:3000',
        ),
      ).toThrow(BadRequestException);

      expect(() =>
        service.processUploadedMedia(
          {
            filename: 'huge.jpg',
            mimetype: 'image/jpeg',
            size: 15 * 1024 * 1024,
            path: 'uploads/nonexistent-huge.jpg',
          },
          'http://localhost:3000',
        ),
      ).toThrow(BadRequestException);
    });
  });
});
