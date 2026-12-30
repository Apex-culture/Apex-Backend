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
      role: UserRole.MEMBER,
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
  let txPostUpdate: jest.Mock;
  let txPostMediaDeleteMany: jest.Mock;
  let txPostEvidenceDeleteMany: jest.Mock;
  let prisma: {
    post: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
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
    txPostUpdate = jest.fn();
    txPostMediaDeleteMany = jest.fn();
    txPostEvidenceDeleteMany = jest.fn();
    prisma = {
      post: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findFirst: jest.fn(),
      },
      craftVillage: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
        fn({
          post: { create: txPostCreate, update: txPostUpdate },
          postMedia: { deleteMany: txPostMediaDeleteMany },
          postEvidence: { deleteMany: txPostEvidenceDeleteMany },
        }),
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
      role: 'MEMBER',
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

  it('returns published post detail by UUID with personalized flags', async () => {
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

  describe('createPost (AV-16)', () => {
    it('allows verified Artisan to create a PUBLISHED post with existing village, media, and evidence', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: AUTHOR_ID,
        role: UserRole.MEMBER,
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
      expect(created.priorityModeration).toBe(true);
      expect(created.evidences).toHaveLength(1);
    });

    it('allows Member to propose a new craft village with region and saves PRIVATE draft', async () => {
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

    it('rejects unsafe javascript: URLs in evidence', async () => {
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

    it('validates uploaded media MIME types and size limits', async () => {
      const valid = await service.processUploadedMedia(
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
        publicId: null,
        provider: 'local',
        mediaType: MediaType.IMAGE,
        mimeType: 'image/jpeg',
        size: 1024 * 1024,
      });

      await expect(
        service.processUploadedMedia(
          {
            filename: 'bad.exe',
            mimetype: 'application/x-msdownload',
            size: 100,
            path: 'uploads/nonexistent-bad.exe',
          },
          'http://localhost:3000',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updatePost & deletePost (AV-17)', () => {
    it('edits own PUBLISHED post directly with isEdited=true and keeps PUBLISHED status', async () => {
      prisma.post.findFirst.mockResolvedValue({
        id: POST_ID_1,
        authorId: AUTHOR_ID,
        status: PostStatus.PUBLISHED,
        title: 'Tiêu đề cũ',
        content: 'Nội dung cũ đủ dài để hợp lệ khi đăng bài viết.',
        villageId: VILLAGE_ID,
        proposedVillageName: null,
        proposedVillageProvince: null,
        proposedVillageRegion: null,
        isEdited: false,
        editedAt: null,
        publishedAt: new Date('2026-12-20T08:00:00.000Z'),
        rejectionOrHideReason: null,
      });
      txPostUpdate.mockResolvedValue(
        makeRawPost({
          title: 'Tiêu đề đã chỉnh sửa',
          isEdited: true,
        }),
      );

      const updated = await service.updatePost(AUTHOR_ID, POST_ID_1, {
        title: 'Tiêu đề đã chỉnh sửa',
        media: [
          {
            mediaType: MediaType.IMAGE,
            url: '/uploads/new-photo.jpg',
            caption: 'Ảnh mới',
            sortOrder: 0,
          },
        ],
      });

      expect(txPostMediaDeleteMany).toHaveBeenCalledWith({
        where: { postId: POST_ID_1 },
      });
      expect(txPostUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: POST_ID_1 },
          data: expect.objectContaining({
            title: 'Tiêu đề đã chỉnh sửa',
            status: PostStatus.PUBLISHED,
            isEdited: true,
          }),
        }),
      );
      expect(updated.id).toBe(POST_ID_1);
    });

    it('blocks editing another user post with ForbiddenException', async () => {
      prisma.post.findFirst.mockResolvedValue({
        id: POST_ID_1,
        authorId: AUTHOR_ID,
        status: PostStatus.PUBLISHED,
        title: 'Tiêu đề',
        content: 'Nội dung đủ dài để kiểm tra quyền sở hữu bài viết.',
        villageId: VILLAGE_ID,
        proposedVillageName: null,
        proposedVillageProvince: null,
        proposedVillageRegion: null,
        isEdited: false,
        editedAt: null,
        publishedAt: new Date(),
        rejectionOrHideReason: null,
      });

      await expect(
        service.updatePost('other-user-id', POST_ID_1, { title: 'Hack' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('blocks editing a PRIVATE post removed for violation', async () => {
      prisma.post.findFirst.mockResolvedValue({
        id: POST_ID_1,
        authorId: AUTHOR_ID,
        status: PostStatus.PRIVATE,
        title: 'Bài vi phạm',
        content: 'Nội dung vi phạm quy định cộng đồng.',
        villageId: VILLAGE_ID,
        proposedVillageName: null,
        proposedVillageProvince: null,
        proposedVillageRegion: null,
        isEdited: false,
        editedAt: null,
        publishedAt: new Date(),
        rejectionOrHideReason: 'Quảng cáo thương mại vi phạm quy định.',
      });

      await expect(
        service.updatePost(AUTHOR_ID, POST_ID_1, {
          status: PostStatus.PUBLISHED,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('soft-deletes own post and blocks deleting other users posts', async () => {
      prisma.post.findFirst.mockResolvedValue({
        id: POST_ID_1,
        authorId: AUTHOR_ID,
        status: PostStatus.PUBLISHED,
        title: 'Tiêu đề',
        content: 'Nội dung',
        villageId: VILLAGE_ID,
        proposedVillageName: null,
        proposedVillageProvince: null,
        proposedVillageRegion: null,
        isEdited: false,
        editedAt: null,
        publishedAt: new Date(),
        rejectionOrHideReason: null,
      });
      prisma.post.update.mockResolvedValue({
        id: POST_ID_1,
        deletedAt: new Date(),
      });

      await expect(
        service.deletePost('other-user-id', POST_ID_1),
      ).rejects.toThrow(ForbiddenException);

      const deleted = await service.deletePost(AUTHOR_ID, POST_ID_1);
      expect(deleted).toEqual({ deleted: true, postId: POST_ID_1 });
      expect(prisma.post.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: POST_ID_1 },
          data: { deletedAt: expect.any(Date) },
        }),
      );
    });

    it('throws NotFoundException when updating or deleting non-existent post', async () => {
      prisma.post.findFirst.mockResolvedValue(null);

      await expect(
        service.updatePost(AUTHOR_ID, POST_ID_1, { title: 'Test mới' }),
      ).rejects.toThrow(NotFoundException);
      await expect(service.deletePost(AUTHOR_ID, POST_ID_1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
