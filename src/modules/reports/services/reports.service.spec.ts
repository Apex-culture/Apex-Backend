import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  ReportReason,
  ReportStatus,
  ReportTargetType,
  UserRole,
} from '@prisma/client';
import { ReportsRepository } from '../repositories/reports.repository';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;
  let repository: {
    findActiveUser: jest.Mock;
    findByReporter: jest.Mock;
    findActiveCommentForReport: jest.Mock;
    findPublishedPostForReport: jest.Mock;
    findExistingCommentReport: jest.Mock;
    findExistingPostReport: jest.Mock;
    createReport: jest.Mock;
  };

  beforeEach(() => {
    repository = {
      findActiveUser: jest.fn().mockResolvedValue({
        id: 'reporter-1',
        isActive: true,
        role: UserRole.MEMBER,
      }),
      findByReporter: jest.fn(),
      findActiveCommentForReport: jest.fn(),
      findPublishedPostForReport: jest.fn(),
      findExistingCommentReport: jest.fn().mockResolvedValue(null),
      findExistingPostReport: jest.fn().mockResolvedValue(null),
      createReport: jest.fn(),
    };
    service = new ReportsService(repository as unknown as ReportsRepository);
  });

  it('creates a PENDING report for another user comment', async () => {
    repository.findActiveCommentForReport.mockResolvedValue({
      id: 'comment-1',
      authorId: 'author-2',
      postId: 'post-1',
    });
    repository.createReport.mockResolvedValue({
      id: 'report-1',
      targetType: ReportTargetType.COMMENT,
      postId: null,
      commentId: 'comment-1',
      reason: ReportReason.SPAM_OR_ADS,
      description: 'Quảng cáo bán hàng',
      status: ReportStatus.PENDING,
      createdAt: new Date('2026-12-28T09:00:00.000Z'),
    });

    const result = await service.reportComment('reporter-1', 'comment-1', {
      reason: ReportReason.SPAM_OR_ADS,
      description: '  Quảng cáo bán hàng  ',
    });

    expect(repository.createReport).toHaveBeenCalledWith({
      reporterId: 'reporter-1',
      targetType: ReportTargetType.COMMENT,
      commentId: 'comment-1',
      reason: ReportReason.SPAM_OR_ADS,
      description: 'Quảng cáo bán hàng',
    });
    expect(result.report.status).toBe(ReportStatus.PENDING);
  });

  it('rejects self-reporting own comment', async () => {
    repository.findActiveCommentForReport.mockResolvedValue({
      id: 'comment-1',
      authorId: 'reporter-1',
      postId: 'post-1',
    });

    await expect(
      service.reportComment('reporter-1', 'comment-1', {
        reason: ReportReason.INACCURATE_INFO,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate report on the same comment', async () => {
    repository.findActiveCommentForReport.mockResolvedValue({
      id: 'comment-1',
      authorId: 'author-2',
      postId: 'post-1',
    });
    repository.findExistingCommentReport.mockResolvedValue({ id: 'report-1' });

    await expect(
      service.reportComment('reporter-1', 'comment-1', {
        reason: ReportReason.INAPPROPRIATE_LANGUAGE,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('requires description when reason is OTHER', async () => {
    await expect(
      service.reportComment('reporter-1', 'comment-1', {
        reason: ReportReason.OTHER,
        description: '   ',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects locked users with ForbiddenException', async () => {
    repository.findActiveUser.mockResolvedValue({
      id: 'reporter-1',
      isActive: false,
      role: UserRole.MEMBER,
    });

    await expect(
      service.reportComment('reporter-1', 'comment-1', {
        reason: ReportReason.SPAM_OR_ADS,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when comment does not exist or is deleted', async () => {
    repository.findActiveCommentForReport.mockResolvedValue(null);

    await expect(
      service.reportComment('reporter-1', 'comment-missing', {
        reason: ReportReason.SPAM_OR_ADS,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('creates a PENDING report for another user post', async () => {
    repository.findPublishedPostForReport.mockResolvedValue({
      id: 'post-1',
      authorId: 'author-2',
    });
    repository.createReport.mockResolvedValue({
      id: 'report-post-1',
      targetType: ReportTargetType.POST,
      postId: 'post-1',
      commentId: null,
      reason: ReportReason.INACCURATE_INFO,
      description: 'Sai địa danh làng nghề',
      status: ReportStatus.PENDING,
      createdAt: new Date('2026-12-29T09:00:00.000Z'),
    });

    const result = await service.createReport('reporter-1', {
      targetType: ReportTargetType.POST,
      postId: 'post-1',
      reason: ReportReason.INACCURATE_INFO,
      description: '  Sai địa danh làng nghề  ',
    });

    expect(repository.createReport).toHaveBeenCalledWith({
      reporterId: 'reporter-1',
      targetType: ReportTargetType.POST,
      postId: 'post-1',
      reason: ReportReason.INACCURATE_INFO,
      description: 'Sai địa danh làng nghề',
    });
    expect(result.report.status).toBe(ReportStatus.PENDING);
  });

  it('rejects self-reporting own post', async () => {
    repository.findPublishedPostForReport.mockResolvedValue({
      id: 'post-1',
      authorId: 'reporter-1',
    });

    await expect(
      service.createReport('reporter-1', {
        targetType: ReportTargetType.POST,
        postId: 'post-1',
        reason: ReportReason.SPAM_OR_ADS,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate report on the same post', async () => {
    repository.findPublishedPostForReport.mockResolvedValue({
      id: 'post-1',
      authorId: 'author-2',
    });
    repository.findExistingPostReport.mockResolvedValue({
      id: 'report-post-1',
    });

    await expect(
      service.createReport('reporter-1', {
        targetType: ReportTargetType.POST,
        postId: 'post-1',
        reason: ReportReason.COPYRIGHT_VIOLATION,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
