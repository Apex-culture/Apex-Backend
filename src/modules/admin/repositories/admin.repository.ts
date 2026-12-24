import { Injectable } from '@nestjs/common';
import { PostStatus, ReportStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary() {
    const [pendingArtisans, pendingPosts, pendingReports] = await Promise.all([
      this.prisma.artisanProfile.count({
        where: { verificationStatus: VerificationStatus.PENDING },
      }),
      this.prisma.post.count({
        where: {
          status: PostStatus.PUBLISHED,
          isVerified: false,
          deletedAt: null,
        },
      }),
      this.prisma.report.count({
        where: { status: ReportStatus.PENDING },
      }),
    ]);

    return {
      pendingArtisans,
      pendingPosts,
      pendingReports,
    };
  }
}
