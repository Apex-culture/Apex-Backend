import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../database/prisma.service';
import { BookmarkTargetType } from '../dto/toggle-bookmark.dto';
import { InteractionsRepository } from './interactions.repository';

describe('InteractionsRepository', () => {
  let repository: InteractionsRepository;

  const transaction = {
    $queryRaw: jest.fn(),
    post: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    postLike: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    postBookmark: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    craftVillage: { findFirst: jest.fn() },
    savedVillage: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
  };

  const prisma = {
    $transaction: jest.fn(
      (operation: (tx: typeof transaction) => Promise<unknown>) =>
        operation(transaction),
    ),
    postBookmark: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    savedVillage: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    transaction.post.findFirst.mockResolvedValue({ id: 'post-id' });
    transaction.postLike.findUnique.mockResolvedValue(null);
    transaction.post.update.mockResolvedValue({ likesCount: 1 });
    transaction.post.findUnique.mockResolvedValue({ likesCount: 0 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InteractionsRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = module.get(InteractionsRepository);
  });

  it('creates one like and increments the count in the same transaction', async () => {
    await expect(
      repository.togglePostLike('user-id', 'post-id'),
    ).resolves.toEqual({
      postId: 'post-id',
      isLiked: true,
      likesCount: 1,
    });

    expect(transaction.$queryRaw).toHaveBeenCalledTimes(1);
    expect(transaction.postLike.create).toHaveBeenCalledWith({
      data: { postId: 'post-id', userId: 'user-id' },
    });
    expect(transaction.post.update).toHaveBeenCalledWith({
      where: { id: 'post-id' },
      data: { likesCount: { increment: 1 } },
      select: { likesCount: true },
    });
  });

  it('removes an existing like without allowing a negative count', async () => {
    transaction.postLike.findUnique.mockResolvedValue({ id: 'like-id' });

    await expect(
      repository.togglePostLike('user-id', 'post-id'),
    ).resolves.toEqual({
      postId: 'post-id',
      isLiked: false,
      likesCount: 0,
    });

    expect(transaction.postLike.delete).toHaveBeenCalledWith({
      where: { id: 'like-id' },
    });
    expect(transaction.post.updateMany).toHaveBeenCalledWith({
      where: { id: 'post-id', likesCount: { gt: 0 } },
      data: { likesCount: { decrement: 1 } },
    });
  });

  it('rejects interactions for unpublished posts', async () => {
    transaction.post.findFirst.mockResolvedValue(null);

    await expect(
      repository.togglePostLike('user-id', 'post-id'),
    ).resolves.toBeNull();

    expect(transaction.postLike.create).not.toHaveBeenCalled();
    expect(transaction.post.update).not.toHaveBeenCalled();
  });

  it('uses separate persistence for village bookmarks', async () => {
    transaction.craftVillage.findFirst.mockResolvedValue({ id: 'village-id' });
    transaction.savedVillage.findUnique.mockResolvedValue(null);

    await expect(
      repository.toggleBookmark(
        'user-id',
        BookmarkTargetType.CRAFT_VILLAGE,
        'village-id',
      ),
    ).resolves.toBe(true);

    expect(transaction.savedVillage.create).toHaveBeenCalledWith({
      data: { villageId: 'village-id', userId: 'user-id' },
    });
    expect(transaction.postBookmark.create).not.toHaveBeenCalled();
  });

  it('returns engagement fields for saved posts', async () => {
    const createdAt = new Date('2025-01-01T00:00:00.000Z');
    prisma.postBookmark.findMany.mockResolvedValue([
      {
        postId: 'post-id',
        createdAt,
        post: {
          id: 'post-id',
          likesCount: 3,
          commentsCount: 1,
          likes: [{ id: 'like-id' }],
          bookmarks: [{ id: 'bookmark-id' }],
        },
      },
    ]);
    prisma.savedVillage.findMany.mockResolvedValue([]);
    prisma.postBookmark.count.mockResolvedValue(1);
    prisma.savedVillage.count.mockResolvedValue(0);

    const result = await repository.getBookmarks(
      'user-id',
      BookmarkTargetType.POST,
      1,
      20,
    );

    expect(result.items[0]).toMatchObject({
      targetType: BookmarkTargetType.POST,
      targetId: 'post-id',
      createdAt,
      post: {
        likes_count: 3,
        comments_count: 1,
        is_liked: true,
        is_bookmarked: true,
      },
    });
  });
});
