import { Injectable } from '@nestjs/common';
import { PostStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import type { CommentSortOrder } from '../dto/get-comments-query.dto';

const COMMENT_AUTHOR_SELECT = {
  id: true,
  fullName: true,
  avatarUrl: true,
  role: true,
  isVerifiedArtisan: true,
  artisanTickStatus: true,
  artisanProfile: {
    select: {
      verificationStatus: true,
    },
  },
};

export interface MappedComment {
  id: string;
  postId: string;
  parentId: string | null;
  content: string;
  isEdited: boolean;
  likesCount: number;
  likes_count: number;
  isLiked: boolean;
  is_liked: boolean;
  createdAt: Date;
  updatedAt: Date;
  isOwner: boolean;
  hasReported: boolean;
  author: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    role: string;
    isVerifiedArtisan: boolean;
  };
  replies: MappedComment[];
  repliesCount: number;
}

interface RawCommentWithRelations {
  id: string;
  postId: string;
  authorId: string;
  parentId: string | null;
  content: string;
  likesCount?: number;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    role: string;
    isVerifiedArtisan?: boolean;
    artisanTickStatus?: string | null;
    artisanProfile: { verificationStatus: VerificationStatus } | null;
  };
  likes?: { id: string }[];
  reports?: { id: string }[];
  replies?: RawCommentWithRelations[];
}

function mapComment(
  comment: RawCommentWithRelations,
  viewerUserId?: string,
): MappedComment {
  const { artisanProfile, ...author } = comment.author;
  const mappedReplies = (comment.replies ?? []).map((reply) =>
    mapComment(reply, viewerUserId),
  );
  const likesCount = comment.likesCount ?? 0;
  const isLiked = Boolean(comment.likes?.length);
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId,
    content: comment.content,
    isEdited: comment.isEdited,
    likesCount,
    likes_count: likesCount,
    isLiked,
    is_liked: isLiked,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    isOwner: Boolean(viewerUserId && comment.authorId === viewerUserId),
    hasReported: Boolean(comment.reports?.length),
    author: {
      id: author.id,
      fullName: author.fullName,
      avatarUrl: author.avatarUrl,
      role: author.role,
      isVerifiedArtisan:
        Boolean(author.isVerifiedArtisan) ||
        author.artisanTickStatus === 'APPROVED' ||
        artisanProfile?.verificationStatus === VerificationStatus.APPROVED,
    },
    replies: mappedReplies,
    repliesCount: mappedReplies.length,
  };
}

@Injectable()
export class CommentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveUser(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, isActive: true, role: true },
    });
  }

  findPublishedPostById(postId: string) {
    return this.prisma.post.findFirst({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      select: { id: true, commentsCount: true },
    });
  }

  async findByPostIdPaginated(
    postId: string,
    page: number,
    limit: number,
    viewerUserId?: string,
    sort: CommentSortOrder = 'newest',
  ) {
    const post = await this.findPublishedPostById(postId);
    if (!post) {
      return null;
    }

    const activeWhere = {
      postId,
      deletedAt: null,
      isHidden: false,
    };

    const topLevelWhere = {
      ...activeWhere,
      parentId: null,
    };

    const viewerInclude = viewerUserId
      ? {
          reports: {
            where: { reporterId: viewerUserId },
            select: { id: true },
          },
          likes: {
            where: { userId: viewerUserId },
            select: { id: true },
          },
        }
      : {};

    const orderBy =
      sort === 'oldest'
        ? [{ createdAt: 'asc' as const }, { id: 'asc' as const }]
        : sort === 'top'
          ? [
              { likesCount: 'desc' as const },
              { createdAt: 'desc' as const },
              { id: 'desc' as const },
            ]
          : [{ createdAt: 'desc' as const }, { id: 'desc' as const }];

    const [rows, topLevelTotal, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: topLevelWhere,
        include: {
          author: { select: COMMENT_AUTHOR_SELECT },
          ...viewerInclude,
          replies: {
            where: {
              deletedAt: null,
              isHidden: false,
            },
            include: {
              author: { select: COMMENT_AUTHOR_SELECT },
              ...viewerInclude,
            },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.comment.count({ where: topLevelWhere }),
      this.prisma.comment.count({ where: activeWhere }),
    ]);

    return {
      comments: rows.map((row) => mapComment(row, viewerUserId)),
      meta: {
        page,
        limit,
        total,
        topLevelTotal,
        hasMore: page * limit < topLevelTotal,
      },
    };
  }

  createComment(
    postId: string,
    authorId: string,
    content: string,
    parentId?: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM posts WHERE id = ${postId}::uuid FOR UPDATE
      `;

      const post = await transaction.post.findFirst({
        where: {
          id: postId,
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!post) {
        return null;
      }

      let resolvedParentId: string | null = null;
      if (parentId) {
        const parent = await transaction.comment.findFirst({
          where: {
            id: parentId,
            postId,
            deletedAt: null,
            isHidden: false,
          },
          select: { id: true, parentId: true },
        });
        if (!parent) {
          return { invalidParent: true as const };
        }
        resolvedParentId = parent.parentId ?? parent.id;
      }

      const created = await transaction.comment.create({
        data: {
          postId,
          authorId,
          parentId: resolvedParentId,
          content,
          isEdited: false,
        },
        include: {
          author: { select: COMMENT_AUTHOR_SELECT },
        },
      });

      const updatedPost = await transaction.post.update({
        where: { id: postId },
        data: { commentsCount: { increment: 1 } },
        select: { commentsCount: true },
      });

      return {
        invalidParent: false as const,
        comment: mapComment(created, authorId),
        commentsCount: updatedPost.commentsCount,
      };
    });
  }

  findActiveCommentById(commentId: string) {
    return this.prisma.comment.findFirst({
      where: {
        id: commentId,
        deletedAt: null,
        isHidden: false,
      },
      include: {
        post: {
          select: {
            id: true,
            status: true,
            deletedAt: true,
          },
        },
        author: { select: COMMENT_AUTHOR_SELECT },
      },
    });
  }

  async updateCommentContent(
    commentId: string,
    content: string,
    viewerUserId: string,
  ) {
    const updated = await this.prisma.comment.update({
      where: { id: commentId },
      data: {
        content,
        isEdited: true,
      },
      include: {
        author: { select: COMMENT_AUTHOR_SELECT },
      },
    });

    return mapComment(updated, viewerUserId);
  }

  mapExistingComment(
    comment: RawCommentWithRelations,
    viewerUserId?: string,
  ): MappedComment {
    return mapComment(comment, viewerUserId);
  }

  softDeleteComment(commentId: string, postId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM posts WHERE id = ${postId}::uuid FOR UPDATE
      `;

      const now = new Date();
      const deleted = await transaction.comment.updateMany({
        where: {
          id: commentId,
          deletedAt: null,
        },
        data: {
          deletedAt: now,
        },
      });

      if (deleted.count === 0) {
        return null;
      }

      const deletedReplies = await transaction.comment.updateMany({
        where: {
          parentId: commentId,
          deletedAt: null,
        },
        data: {
          deletedAt: now,
        },
      });

      const totalRemoved = deleted.count + deletedReplies.count;
      const currentPost = await transaction.post.findUnique({
        where: { id: postId },
        select: { commentsCount: true },
      });
      const nextCount = Math.max(
        0,
        (currentPost?.commentsCount ?? 0) - totalRemoved,
      );

      await transaction.post.update({
        where: { id: postId },
        data: {
          commentsCount: nextCount,
        },
      });

      return {
        deletedCommentId: commentId,
        postId,
        commentsCount: nextCount,
      };
    });
  }

  toggleCommentLike(userId: string, commentId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM comments WHERE id = ${commentId}::uuid FOR UPDATE
      `;

      const comment = await transaction.comment.findFirst({
        where: {
          id: commentId,
          deletedAt: null,
          isHidden: false,
          post: {
            status: PostStatus.PUBLISHED,
            deletedAt: null,
          },
        },
        select: { id: true, postId: true },
      });
      if (!comment) {
        return null;
      }

      const existing = await transaction.commentLike.findUnique({
        where: {
          commentId_userId: { commentId, userId },
        },
        select: { id: true },
      });

      if (existing) {
        await transaction.commentLike.delete({ where: { id: existing.id } });
        await transaction.comment.updateMany({
          where: { id: commentId, likesCount: { gt: 0 } },
          data: { likesCount: { decrement: 1 } },
        });
        const updated = await transaction.comment.findUnique({
          where: { id: commentId },
          select: { likesCount: true },
        });
        return {
          commentId,
          postId: comment.postId,
          isLiked: false,
          likesCount: updated?.likesCount ?? 0,
        };
      }

      await transaction.commentLike.create({
        data: { commentId, userId },
      });
      const updated = await transaction.comment.update({
        where: { id: commentId },
        data: { likesCount: { increment: 1 } },
        select: { likesCount: true },
      });
      return {
        commentId,
        postId: comment.postId,
        isLiked: true,
        likesCount: updated.likesCount,
      };
    });
  }

  async findCommentLikes(commentId: string) {
    const comment = await this.prisma.comment.findFirst({
      where: {
        id: commentId,
        deletedAt: null,
        isHidden: false,
      },
      select: { id: true, likesCount: true },
    });
    if (!comment) {
      return null;
    }

    const likes = await this.prisma.commentLike.findMany({
      where: { commentId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: COMMENT_AUTHOR_SELECT },
      },
      take: 100,
    });

    return {
      commentId,
      total: likes.length,
      users: likes.map((like) => {
        const { artisanProfile, ...author } = like.user;
        return {
          id: author.id,
          fullName: author.fullName,
          avatarUrl: author.avatarUrl,
          role: author.role,
          isVerifiedArtisan:
            artisanProfile?.verificationStatus === VerificationStatus.APPROVED,
          likedAt: like.createdAt,
        };
      }),
    };
  }
}
