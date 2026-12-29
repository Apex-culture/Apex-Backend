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

  listArtisanVerifications(status?: VerificationStatus) {
    return this.prisma.artisanProfile.findMany({
      where: {
        ...(status ? { verificationStatus: status } : {}),
        user: { deletedAt: null },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phoneNumber: true,
            avatarUrl: true,
            role: true,
            isVerifiedArtisan: true,
            artisanTickStatus: true,
            artisanVerifiedAt: true,
          },
        },
        craftType: { select: { id: true, name: true, slug: true } },
        craftVillage: {
          select: { id: true, name: true, slug: true, province: true },
        },
        verifiedBy: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  findArtisanProfileById(id: string) {
    return this.prisma.artisanProfile.findUnique({
      where: { id },
      select: { id: true, userId: true, verificationStatus: true },
    });
  }

  async moderateArtisanVerification(
    artisanProfileId: string,
    userId: string,
    adminId: string,
    status: VerificationStatus,
    rejectionReason?: string,
  ) {
    const isApproved = status === VerificationStatus.APPROVED;
    const verifiedAt = isApproved ? new Date() : null;

    return this.prisma.$transaction(async (tx) => {
      const updatedProfile = await tx.artisanProfile.update({
        where: { id: artisanProfileId },
        data: {
          verificationStatus: status,
          rejectionReason: isApproved ? null : rejectionReason?.trim() || null,
          verifiedAt,
          verifiedById: adminId,
        },
      });

      // Keep user's single role intact (MEMBER) and toggle the verified Artisan tick fields.
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          isVerifiedArtisan: isApproved,
          artisanTickStatus: status,
          artisanVerifiedAt: verifiedAt,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isVerifiedArtisan: true,
          artisanTickStatus: true,
          artisanVerifiedAt: true,
        },
      });

      return {
        artisanProfile: updatedProfile,
        user: updatedUser,
      };
    });
  }
}
