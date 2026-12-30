import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, UserRole } from '@prisma/client';
import { COMMENT_MAX_LENGTH } from '../dto/create-comment.dto';
import type { CommentSortOrder } from '../dto/get-comments-query.dto';
import { CommentsRepository } from '../repositories/comments.repository';

@Injectable()
export class CommentsService {
  constructor(private readonly commentsRepository: CommentsRepository) {}

  private normalizeContent(raw: string): string {
    const trimmed = raw?.trim() ?? '';
    if (trimmed.length === 0) {
      throw new BadRequestException('Nội dung bình luận không được để trống.');
    }
    if (trimmed.length > COMMENT_MAX_LENGTH) {
      throw new BadRequestException(
        `Bình luận tối đa ${COMMENT_MAX_LENGTH} ký tự.`,
      );
    }
    return trimmed;
  }

  private async ensureActiveUser(userId: string) {
    const user = await this.commentsRepository.findActiveUser(userId);
    if (!user || !user.isActive) {
      throw new ForbiddenException('Tài khoản của bạn hiện đang bị khóa.');
    }
    return user;
  }

  async findByPostId(
    postId: string,
    page = 1,
    limit = 20,
    viewerUserId?: string,
    sort: CommentSortOrder = 'newest',
  ) {
    const result = await this.commentsRepository.findByPostIdPaginated(
      postId,
      page,
      limit,
      viewerUserId,
      sort,
    );
    if (!result) {
      throw new NotFoundException('Bài viết không còn khả dụng.');
    }
    return result;
  }

  async createComment(
    postId: string,
    userId: string,
    rawContent: string,
    parentId?: string,
  ) {
    await this.ensureActiveUser(userId);
    const content = this.normalizeContent(rawContent);

    const result = await this.commentsRepository.createComment(
      postId,
      userId,
      content,
      parentId,
    );
    if (!result) {
      throw new NotFoundException('Bài viết không còn khả dụng.');
    }
    if (result.invalidParent) {
      throw new NotFoundException('Bình luận gốc không tồn tại.');
    }

    return {
      comment: result.comment,
      commentsCount: result.commentsCount,
      comments_count: result.commentsCount,
    };
  }

  async updateComment(commentId: string, userId: string, rawContent: string) {
    await this.ensureActiveUser(userId);
    const content = this.normalizeContent(rawContent);

    const existing =
      await this.commentsRepository.findActiveCommentById(commentId);
    if (
      !existing ||
      !existing.post ||
      existing.post.status !== PostStatus.PUBLISHED ||
      existing.post.deletedAt !== null
    ) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }

    if (existing.authorId !== userId) {
      throw new ForbiddenException(
        'Bạn không có quyền chỉnh sửa bình luận này.',
      );
    }

    if (existing.content === content) {
      return {
        comment: this.commentsRepository.mapExistingComment(existing, userId),
      };
    }

    const updated = await this.commentsRepository.updateCommentContent(
      commentId,
      content,
      userId,
    );
    return { comment: updated };
  }

  async deleteComment(commentId: string, userId: string, userRole: string) {
    await this.ensureActiveUser(userId);

    const existing =
      await this.commentsRepository.findActiveCommentById(commentId);
    if (!existing) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }

    if (
      existing.authorId !== userId &&
      userRole !== (UserRole.ADMIN as string)
    ) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này.');
    }

    const deleted = await this.commentsRepository.softDeleteComment(
      commentId,
      existing.postId,
    );
    if (!deleted) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }

    return {
      deletedCommentId: deleted.deletedCommentId,
      postId: deleted.postId,
      commentsCount: deleted.commentsCount,
      comments_count: deleted.commentsCount,
    };
  }

  async toggleCommentLike(commentId: string, userId: string) {
    await this.ensureActiveUser(userId);

    const result = await this.commentsRepository.toggleCommentLike(
      userId,
      commentId,
    );
    if (!result) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }

    return {
      commentId: result.commentId,
      comment_id: result.commentId,
      postId: result.postId,
      isLiked: result.isLiked,
      is_liked: result.isLiked,
      likesCount: result.likesCount,
      likes_count: result.likesCount,
    };
  }

  async getCommentLikes(commentId: string) {
    const result = await this.commentsRepository.findCommentLikes(commentId);
    if (!result) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }
    return result;
  }
}
