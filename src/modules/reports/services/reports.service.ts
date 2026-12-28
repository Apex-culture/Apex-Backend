import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ReportReason, ReportTargetType } from '@prisma/client';
import {
  CreateReportDto,
  REPORT_DESCRIPTION_MAX_LENGTH,
  ReportCommentDto,
} from '../dto/create-report.dto';
import { ReportsRepository } from '../repositories/reports.repository';

@Injectable()
export class ReportsService {
  constructor(private readonly reportsRepository: ReportsRepository) {}

  findMyReports(reporterId: string) {
    return this.reportsRepository.findByReporter(reporterId);
  }

  private normalizeDescription(
    reason: ReportReason,
    rawDescription?: string,
  ): string | null {
    const trimmed = rawDescription?.trim() ?? '';
    if (trimmed.length > REPORT_DESCRIPTION_MAX_LENGTH) {
      throw new BadRequestException(
        `Ghi chú tối đa ${REPORT_DESCRIPTION_MAX_LENGTH} ký tự.`,
      );
    }
    if (reason === ReportReason.OTHER && trimmed.length === 0) {
      throw new BadRequestException(
        'Vui lòng nhập mô tả chi tiết khi chọn Lý do khác.',
      );
    }
    return trimmed.length > 0 ? trimmed : null;
  }

  private async ensureActiveUser(reporterId: string) {
    const user = await this.reportsRepository.findActiveUser(reporterId);
    if (!user || !user.isActive) {
      throw new ForbiddenException('Tài khoản của bạn hiện đang bị khóa.');
    }
  }

  async reportComment(
    reporterId: string,
    commentId: string,
    dto: ReportCommentDto,
  ) {
    await this.ensureActiveUser(reporterId);
    const description = this.normalizeDescription(dto.reason, dto.description);

    const comment =
      await this.reportsRepository.findActiveCommentForReport(commentId);
    if (!comment) {
      throw new NotFoundException('Bình luận không còn tồn tại.');
    }

    if (comment.authorId === reporterId) {
      throw new BadRequestException(
        'Bạn không thể báo cáo bình luận của chính mình.',
      );
    }

    const existing = await this.reportsRepository.findExistingCommentReport(
      reporterId,
      commentId,
    );
    if (existing) {
      throw new ConflictException('Bạn đã báo cáo bình luận này trước đó.');
    }

    try {
      const report = await this.reportsRepository.createReport({
        reporterId,
        targetType: ReportTargetType.COMMENT,
        commentId,
        reason: dto.reason,
        description,
      });
      return { report };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Bạn đã báo cáo bình luận này trước đó.');
      }
      throw error;
    }
  }

  async createReport(reporterId: string, dto: CreateReportDto) {
    if (dto.targetType === ReportTargetType.COMMENT) {
      if (!dto.commentId) {
        throw new BadRequestException('Thiếu mã bình luận cần báo cáo.');
      }
      return this.reportComment(reporterId, dto.commentId, {
        reason: dto.reason,
        description: dto.description,
      });
    }

    await this.ensureActiveUser(reporterId);
    if (!dto.postId) {
      throw new BadRequestException('Thiếu mã bài viết cần báo cáo.');
    }
    const description = this.normalizeDescription(dto.reason, dto.description);

    const post = await this.reportsRepository.findPublishedPostForReport(
      dto.postId,
    );
    if (!post) {
      throw new NotFoundException('Bài viết không còn khả dụng.');
    }
    if (post.authorId === reporterId) {
      throw new BadRequestException(
        'Bạn không thể báo cáo bài viết của chính mình.',
      );
    }

    const existing = await this.reportsRepository.findExistingPostReport(
      reporterId,
      dto.postId,
    );
    if (existing) {
      throw new ConflictException('Bạn đã báo cáo bài viết này trước đó.');
    }

    try {
      const report = await this.reportsRepository.createReport({
        reporterId,
        targetType: ReportTargetType.POST,
        postId: dto.postId,
        reason: dto.reason,
        description,
      });
      return { report };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Bạn đã báo cáo bài viết này trước đó.');
      }
      throw error;
    }
  }
}
