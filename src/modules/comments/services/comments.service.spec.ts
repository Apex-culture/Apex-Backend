import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, UserRole, VerificationStatus } from '@prisma/client';
import { CommentsRepository } from '../repositories/comments.repository';
import { CommentsService } from './comments.service';

describe('CommentsService', () => {
  let service: CommentsService;
  let repository: {
    findActiveUser: jest.Mock;
    findByPostIdPaginated: jest.Mock;
    createComment: jest.Mock;
    findActiveCommentById: jest.Mock;
    updateCommentContent: jest.Mock;
    mapExistingComment: jest.Mock;
    softDeleteComment: jest.Mock;
    toggleCommentLike: jest.Mock;
    findCommentLikes: jest.Mock;
  };

  const baseComment = {
    id: 'comment-1',
    postId: 'post-1',
    parentId: null,
    content: 'Làng gốm Thanh Hà mở cửa lúc mấy giờ ạ?',
    isEdited: false,
    createdAt: new Date('2026-12-28T08:00:00.000Z'),
    updatedAt: new Date('2026-12-28T08:00:00.000Z'),
    isOwner: true,
    hasReported: false,
    author: {
      id: 'user-1',
      fullName: 'Nguyễn Minh Anh',
      avatarUrl: null,
      role: UserRole.MEMBER,
      isVerifiedArtisan: false,
    },
  };

  beforeEach(() => {
    repository = {
      findActiveUser: jest.fn().mockResolvedValue({
        id: 'user-1',
        isActive: true,
        role: UserRole.MEMBER,
      }),
      findByPostIdPaginated: jest.fn(),
      createComment: jest.fn(),
      findActiveCommentById: jest.fn(),
      updateCommentContent: jest.fn(),
      mapExistingComment: jest.fn(),
      softDeleteComment: jest.fn(),
      toggleCommentLike: jest.fn(),
      findCommentLikes: jest.fn(),
    };
    service = new CommentsService(repository as unknown as CommentsRepository);
  });

  describe('findByPostId', () => {
    it('returns paginated comments for a published post', async () => {
      repository.findByPostIdPaginated.mockResolvedValue({
        comments: [baseComment],
        meta: { page: 1, limit: 20, total: 1, hasMore: false },
      });

      const result = await service.findByPostId('post-1', 1, 20, 'user-1');
      expect(result.comments).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('throws NotFoundException when post is unavailable', async () => {
      repository.findByPostIdPaginated.mockResolvedValue(null);

      await expect(service.findByPostId('post-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createComment', () => {
    it('trims content, creates comment, and returns incremented count', async () => {
      repository.createComment.mockResolvedValue({
        invalidParent: false,
        comment: baseComment,
        commentsCount: 5,
      });

      const result = await service.createComment(
        'post-1',
        'user-1',
        '  Làng gốm Thanh Hà mở cửa lúc mấy giờ ạ?  ',
      );

      expect(repository.createComment).toHaveBeenCalledWith(
        'post-1',
        'user-1',
        'Làng gốm Thanh Hà mở cửa lúc mấy giờ ạ?',
        undefined,
      );
      expect(result.commentsCount).toBe(5);
      expect(result.comments_count).toBe(5);
    });

    it('rejects whitespace-only content with BadRequestException', async () => {
      await expect(
        service.createComment('post-1', 'user-1', '    '),
      ).rejects.toThrow(BadRequestException);
      expect(repository.createComment).not.toHaveBeenCalled();
    });

    it('rejects content longer than 500 characters', async () => {
      await expect(
        service.createComment('post-1', 'user-1', 'a'.repeat(501)),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects locked users with ForbiddenException', async () => {
      repository.findActiveUser.mockResolvedValue({
        id: 'user-1',
        isActive: false,
        role: UserRole.MEMBER,
      });

      await expect(
        service.createComment('post-1', 'user-1', 'Xin chào'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when target post is unpublished', async () => {
      repository.createComment.mockResolvedValue(null);

      await expect(
        service.createComment('post-private', 'user-1', 'Xin chào'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateComment', () => {
    const existingRaw = {
      id: 'comment-1',
      postId: 'post-1',
      authorId: 'user-1',
      parentId: null,
      content: 'Nội dung cũ',
      isEdited: false,
      createdAt: new Date('2026-12-28T08:00:00.000Z'),
      updatedAt: new Date('2026-12-28T08:00:00.000Z'),
      post: { id: 'post-1', status: PostStatus.PUBLISHED, deletedAt: null },
      author: {
        id: 'user-1',
        fullName: 'Nguyễn Minh Anh',
        avatarUrl: null,
        role: UserRole.MEMBER,
        artisanProfile: { verificationStatus: VerificationStatus.PENDING },
      },
    };

    it('updates own comment and marks isEdited=true', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);
      repository.updateCommentContent.mockResolvedValue({
        ...baseComment,
        content: 'Nội dung mới',
        isEdited: true,
      });

      const result = await service.updateComment(
        'comment-1',
        'user-1',
        '  Nội dung mới ',
      );

      expect(repository.updateCommentContent).toHaveBeenCalledWith(
        'comment-1',
        'Nội dung mới',
        'user-1',
      );
      expect(result.comment.isEdited).toBe(true);
    });

    it('returns existing comment without DB update if content unchanged', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);
      repository.mapExistingComment.mockReturnValue({
        ...baseComment,
        content: 'Nội dung cũ',
      });

      const result = await service.updateComment(
        'comment-1',
        'user-1',
        'Nội dung cũ',
      );

      expect(repository.updateCommentContent).not.toHaveBeenCalled();
      expect(result.comment.content).toBe('Nội dung cũ');
    });

    it('forbids editing another user comment', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);

      await expect(
        service.updateComment('comment-1', 'other-user', 'Sửa trộm'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteComment', () => {
    const existingRaw = {
      id: 'comment-1',
      postId: 'post-1',
      authorId: 'user-1',
    };

    it('allows author to soft-delete own comment', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);
      repository.softDeleteComment.mockResolvedValue({
        deletedCommentId: 'comment-1',
        postId: 'post-1',
        commentsCount: 4,
      });

      const result = await service.deleteComment(
        'comment-1',
        'user-1',
        UserRole.MEMBER,
      );

      expect(result.deletedCommentId).toBe('comment-1');
      expect(result.commentsCount).toBe(4);
    });

    it('allows Admin to soft-delete another user comment', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);
      repository.softDeleteComment.mockResolvedValue({
        deletedCommentId: 'comment-1',
        postId: 'post-1',
        commentsCount: 4,
      });

      const result = await service.deleteComment(
        'comment-1',
        'admin-1',
        UserRole.ADMIN,
      );

      expect(result.deletedCommentId).toBe('comment-1');
    });

    it('forbids non-admin user from deleting another user comment', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);

      await expect(
        service.deleteComment('comment-1', 'user-2', UserRole.MEMBER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when comment was already deleted', async () => {
      repository.findActiveCommentById.mockResolvedValue(existingRaw);
      repository.softDeleteComment.mockResolvedValue(null);

      await expect(
        service.deleteComment('comment-1', 'user-1', UserRole.MEMBER),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('toggleCommentLike', () => {
    it('toggles comment like and returns updated count', async () => {
      repository.toggleCommentLike.mockResolvedValue({
        commentId: 'comment-1',
        postId: 'post-1',
        isLiked: true,
        likesCount: 3,
      });

      const result = await service.toggleCommentLike('comment-1', 'user-1');

      expect(repository.toggleCommentLike).toHaveBeenCalledWith(
        'user-1',
        'comment-1',
      );
      expect(result).toMatchObject({
        commentId: 'comment-1',
        isLiked: true,
        likesCount: 3,
      });
    });

    it('throws NotFoundException when comment does not exist', async () => {
      repository.toggleCommentLike.mockResolvedValue(null);

      await expect(
        service.toggleCommentLike('comment-missing', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getCommentLikes', () => {
    it('returns users who liked a comment', async () => {
      repository.findCommentLikes.mockResolvedValue({
        commentId: 'comment-1',
        total: 1,
        users: [
          {
            id: 'user-1',
            fullName: 'Nguyễn Minh Anh',
            avatarUrl: null,
            role: UserRole.MEMBER,
            isVerifiedArtisan: false,
            likedAt: new Date('2026-12-30T02:00:00.000Z'),
          },
        ],
      });

      const result = await service.getCommentLikes('comment-1');
      expect(result.total).toBe(1);
      expect(result.users[0].fullName).toBe('Nguyễn Minh Anh');
    });

    it('throws NotFoundException when comment is missing', async () => {
      repository.findCommentLikes.mockResolvedValue(null);

      await expect(service.getCommentLikes('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
