import { Injectable } from '@nestjs/common';
import { Prisma, UserRole, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import { QueryAdminUsersDto } from '../dto/query-admin-users.dto';

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  phoneNumber: true,
  fullName: true,
  role: true,
  avatarUrl: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  artisanProfile: {
    select: {
      id: true,
      craftName: true,
      yearsOfExperience: true,
      workshopAddress: true,
      businessLicenseNumber: true,
      businessLicenseUrl: true,
      verificationStatus: true,
      rejectionReason: true,
      verifiedAt: true,
      craftType: {
        select: {
          id: true,
          name: true,
        },
      },
      craftVillage: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary() {
    const [pendingArtisans, pendingPosts, pendingReports] = await Promise.all([
      this.prisma.artisanProfile.count({
        where: { verificationStatus: 'PENDING' },
      }),
      this.prisma.post.count({
        where: { deletedAt: null, isVerified: false },
      }),
      this.prisma.report.count({
        where: { status: 'PENDING' },
      }),
    ]);

    return {
      pendingArtisans,
      pendingPosts,
      pendingReports,
    };
  }

  async findUsers(query: QueryAdminUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.role ? { role: query.role } : {}),
      ...(typeof query.isActive === 'boolean'
        ? { isActive: query.isActive }
        : {}),
      ...(query.verificationStatus
        ? {
            artisanProfile: {
              is: { verificationStatus: query.verificationStatus },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: ADMIN_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findUserById(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: ADMIN_USER_SELECT,
    });
  }

  async updateUserStatus(userId: string, isActive: boolean) {
    return this.prisma.$transaction(async (tx) => {
      if (!isActive) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return tx.user.update({
        where: { id: userId },
        data: { isActive },
        select: ADMIN_USER_SELECT,
      });
    });
  }

  async moderateArtisanApplication(
    userId: string,
    adminId: string,
    dto: ModerateArtisanDto,
    currentRole: UserRole,
    hasArtisanProfile: boolean,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const isApproved = dto.verificationStatus === VerificationStatus.APPROVED;
      const isRejected = dto.verificationStatus === VerificationStatus.REJECTED;

      if (hasArtisanProfile) {
        await tx.artisanProfile.update({
          where: { userId },
          data: {
            verificationStatus: dto.verificationStatus,
            verifiedAt: isApproved ? new Date() : null,
            verifiedById: isApproved || isRejected ? adminId : null,
            rejectionReason: isRejected
              ? (dto.rejectionReason?.trim() ?? null)
              : null,
          },
        });
      } else {
        await tx.artisanProfile.create({
          data: {
            userId,
            craftName: 'Nghệ nhân thủ công',
            verificationStatus: dto.verificationStatus,
            verifiedAt: isApproved ? new Date() : null,
            verifiedById: isApproved ? adminId : null,
          },
        });
      }

      if (isApproved && currentRole !== UserRole.ADMIN) {
        await tx.user.update({
          where: { id: userId },
          data: { role: UserRole.ARTISAN },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: ADMIN_USER_SELECT,
      });
    });
  }
}
