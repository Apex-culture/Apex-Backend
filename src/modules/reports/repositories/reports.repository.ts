import { Injectable } from '@nestjs/common';
import {
  PostStatus,
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveUser(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, isActive: true, role: true },
    });
  }

  findByReporter(reporterId: string) {
    return this.prisma.report.findMany({
      where: { reporterId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  findActiveCommentForReport(commentId: string) {
    return this.prisma.comment.findFirst({
      where: {
        id: commentId,
        deletedAt: null,
        isHidden: false,
        post: {
          status: PostStatus.PUBLISHED,
          deletedAt: null,
        },
      },
      select: {
        id: true,
        authorId: true,
        postId: true,
      },
    });
  }

  findPublishedPostForReport(postId: string) {
    return this.prisma.post.findFirst({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
        deletedAt: null,
      },
      select: {
        id: true,
        authorId: true,
      },
    });
  }

  findExistingCommentReport(reporterId: string, commentId: string) {
    return this.prisma.report.findUnique({
      where: {
        reporterId_commentId: {
          reporterId,
          commentId,
        },
      },
      select: { id: true },
    });
  }

  findExistingPostReport(reporterId: string, postId: string) {
    return this.prisma.report.findUnique({
      where: {
        reporterId_postId: {
          reporterId,
          postId,
        },
      },
      select: { id: true },
    });
  }

  createReport(input: {
    reporterId: string;
    targetType: ReportTargetType;
    postId?: string | null;
    commentId?: string | null;
    reason: ReportReason;
    description: string | null;
  }) {
    return this.prisma.report.create({
      data: {
        reporterId: input.reporterId,
        targetType: input.targetType,
        postId: input.postId ?? null,
        commentId: input.commentId ?? null,
        reason: input.reason,
        description: input.description,
        status: ReportStatus.PENDING,
      },
      select: {
        id: true,
        targetType: true,
        postId: true,
        commentId: true,
        reason: true,
        description: true,
        status: true,
        createdAt: true,
      },
    });
  }
}
