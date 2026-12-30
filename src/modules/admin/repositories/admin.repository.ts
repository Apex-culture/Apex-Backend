import { Injectable } from '@nestjs/common';
import {
  PostStatus,
  ReportStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary() {
    const [
      pendingArtisans,
      pendingPosts,
      pendingReports,
      totalUsers,
      totalVillages,
    ] = await Promise.all([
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
      this.prisma.user.count({
        where: { deletedAt: null },
      }),
      this.prisma.craftVillage.count({
        where: { deletedAt: null },
      }),
    ]);

    return {
      pendingArtisans,
      pendingPosts,
      pendingReports,
      totalUsers,
      totalVillages,
    };
  }

  listUsers(search?: string, filter?: string) {
    const trimmed = search?.trim();
    return this.prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(trimmed
          ? {
              OR: [
                { fullName: { contains: trimmed, mode: 'insensitive' } },
                { email: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(filter === 'VERIFIED'
          ? { isVerifiedArtisan: true }
          : filter === 'PENDING'
            ? { artisanTickStatus: VerificationStatus.PENDING }
            : filter === 'LOCKED'
              ? { isActive: false }
              : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        isVerifiedArtisan: true,
        artisanTickStatus: true,
        artisanVerifiedAt: true,
        createdAt: true,
      },
    });
  }

  findUserById(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, role: true, isActive: true },
    });
  }

  updateUserStatus(id: string, isActive: boolean) {
    return this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        isVerifiedArtisan: true,
        artisanTickStatus: true,
      },
    });
  }

  isProtectedRole(role: UserRole): boolean {
    return role === UserRole.ADMIN;
  }

  listVillageMedia(mediaType?: 'IMAGE' | 'VIDEO', villageId?: string) {
    if (mediaType && villageId) {
      return this.prisma.$queryRaw`
        SELECT m.id, m.village_id AS "villageId", v.name AS "villageName", v.slug AS "villageSlug",
               m.media_type AS "mediaType", m.category, m.title, m.caption,
               m.url, m.thumbnail_url AS "thumbnailUrl", m.platform, m.duration,
               m.source_name AS "sourceName", m.license_credit AS "licenseCredit",
               m.is_active AS "isActive", m.sort_order AS "sortOrder", m.created_at AS "createdAt"
        FROM village_media m
        JOIN craft_villages v ON v.id = m.village_id
        WHERE m.media_type = ${mediaType}::"MediaType"
          AND m.village_id = ${villageId}::uuid
        ORDER BY v.name ASC, m.sort_order ASC
      `;
    }
    if (mediaType) {
      return this.prisma.$queryRaw`
        SELECT m.id, m.village_id AS "villageId", v.name AS "villageName", v.slug AS "villageSlug",
               m.media_type AS "mediaType", m.category, m.title, m.caption,
               m.url, m.thumbnail_url AS "thumbnailUrl", m.platform, m.duration,
               m.source_name AS "sourceName", m.license_credit AS "licenseCredit",
               m.is_active AS "isActive", m.sort_order AS "sortOrder", m.created_at AS "createdAt"
        FROM village_media m
        JOIN craft_villages v ON v.id = m.village_id
        WHERE m.media_type = ${mediaType}::"MediaType"
        ORDER BY v.name ASC, m.sort_order ASC
      `;
    }
    if (villageId) {
      return this.prisma.$queryRaw`
        SELECT m.id, m.village_id AS "villageId", v.name AS "villageName", v.slug AS "villageSlug",
               m.media_type AS "mediaType", m.category, m.title, m.caption,
               m.url, m.thumbnail_url AS "thumbnailUrl", m.platform, m.duration,
               m.source_name AS "sourceName", m.license_credit AS "licenseCredit",
               m.is_active AS "isActive", m.sort_order AS "sortOrder", m.created_at AS "createdAt"
        FROM village_media m
        JOIN craft_villages v ON v.id = m.village_id
        WHERE m.village_id = ${villageId}::uuid
        ORDER BY m.media_type DESC, m.sort_order ASC
      `;
    }
    return this.prisma.$queryRaw`
      SELECT m.id, m.village_id AS "villageId", v.name AS "villageName", v.slug AS "villageSlug",
             m.media_type AS "mediaType", m.category, m.title, m.caption,
             m.url, m.thumbnail_url AS "thumbnailUrl", m.platform, m.duration,
             m.source_name AS "sourceName", m.license_credit AS "licenseCredit",
             m.is_active AS "isActive", m.sort_order AS "sortOrder", m.created_at AS "createdAt"
      FROM village_media m
      JOIN craft_villages v ON v.id = m.village_id
      ORDER BY m.media_type DESC, v.name ASC, m.sort_order ASC
    `;
  }

  async updateVillageMediaStatus(id: string, isActive: boolean) {
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; isActive: boolean }>
    >`
      UPDATE village_media
      SET is_active = ${isActive}, updated_at = NOW()
      WHERE id = ${id}::uuid
      RETURNING id, is_active AS "isActive"
    `;
    return rows[0] ?? null;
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
