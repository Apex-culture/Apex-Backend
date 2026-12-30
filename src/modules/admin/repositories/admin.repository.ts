import { Injectable } from '@nestjs/common';
import {
  MediaType,
  PostStatus,
  Region,
  ReportStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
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

  listUsers(search?: string, filter?: string, role?: UserRole) {
    const trimmed = search?.trim();
    const validRole =
      role && Object.values(UserRole).includes(role) ? role : undefined;
    return this.prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(validRole ? { role: validRole } : {}),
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

  async updateUserStatus(id: string, isActive: boolean) {
    return this.prisma.$transaction(async (tx) => {
      if (!isActive) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return tx.user.update({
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

  listCraftTypes() {
    return this.prisma.craftType.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
  }

  createVillage(data: {
    name: string;
    slug: string;
    craftTypeId: string;
    province: string;
    region: Region;
    address: string;
    shortDescription?: string;
    description?: string;
    history?: string;
    openingHours?: string;
    latitude?: number;
    longitude?: number;
    thumbnailUrl?: string;
    isVerified?: boolean;
  }) {
    return this.prisma.craftVillage.create({
      data: {
        name: data.name,
        slug: data.slug,
        craftTypeId: data.craftTypeId,
        province: data.province,
        region: data.region,
        address: data.address,
        shortDescription: data.shortDescription ?? null,
        description: data.description ?? null,
        history: data.history ?? null,
        openingHours: data.openingHours ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        thumbnailUrl: data.thumbnailUrl ?? null,
        coverImageUrl: data.thumbnailUrl ?? null,
        isVerified: data.isVerified ?? true,
        status: 'ACTIVE',
      },
    });
  }

  findVillageById(id: string) {
    return this.prisma.craftVillage.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, slug: true },
    });
  }

  updateVillage(
    id: string,
    data: {
      name?: string;
      craftTypeId?: string;
      province?: string;
      region?: Region;
      address?: string;
      shortDescription?: string;
      description?: string;
      history?: string;
      openingHours?: string;
      latitude?: number;
      longitude?: number;
      thumbnailUrl?: string;
      isVerified?: boolean;
    },
  ) {
    return this.prisma.craftVillage.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.craftTypeId !== undefined
          ? { craftTypeId: data.craftTypeId }
          : {}),
        ...(data.province !== undefined ? { province: data.province } : {}),
        ...(data.region !== undefined ? { region: data.region } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.shortDescription !== undefined
          ? { shortDescription: data.shortDescription }
          : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.history !== undefined ? { history: data.history } : {}),
        ...(data.openingHours !== undefined
          ? { openingHours: data.openingHours }
          : {}),
        ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
        ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
        ...(data.thumbnailUrl !== undefined
          ? {
              thumbnailUrl: data.thumbnailUrl,
              coverImageUrl: data.thumbnailUrl,
            }
          : {}),
        ...(data.isVerified !== undefined
          ? { isVerified: data.isVerified }
          : {}),
      },
    });
  }

  softDeleteVillage(id: string) {
    return this.prisma.craftVillage.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'INACTIVE' },
      select: { id: true, deletedAt: true },
    });
  }

  async createVillageMedia(data: {
    villageId: string;
    mediaType: MediaType;
    category: string;
    title?: string | null;
    caption?: string | null;
    url: string;
    thumbnailUrl?: string | null;
    platform?: string | null;
    duration?: string | null;
    sourceName?: string | null;
    licenseCredit?: string | null;
    isActive: boolean;
  }) {
    const id = randomUUID();
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        villageId: string;
        mediaType: MediaType;
        category: string;
        title: string | null;
        caption: string | null;
        url: string;
        thumbnailUrl: string | null;
        platform: string | null;
        duration: string | null;
        sourceName: string | null;
        licenseCredit: string | null;
        isActive: boolean;
      }>
    >`
      INSERT INTO village_media
        (id, village_id, media_type, category, title, caption, url, thumbnail_url, platform, duration, source_name, license_credit, sort_order, is_active, created_at, updated_at)
      VALUES
        (${id}::uuid, ${data.villageId}::uuid, ${data.mediaType}::"MediaType", ${data.category}, ${data.title ?? null}, ${data.caption ?? null}, ${data.url}, ${data.thumbnailUrl ?? null}, ${data.platform ?? null}, ${data.duration ?? null}, ${data.sourceName ?? null}, ${data.licenseCredit ?? null}, 0, ${data.isActive}, NOW(), NOW())
      RETURNING id, village_id AS "villageId", media_type AS "mediaType", category, title, caption,
                url, thumbnail_url AS "thumbnailUrl", platform, duration, source_name AS "sourceName",
                license_credit AS "licenseCredit", is_active AS "isActive"
    `;
    return rows[0];
  }

  async updateVillageMedia(
    id: string,
    data: {
      villageId?: string;
      category?: string;
      title?: string;
      caption?: string;
      url?: string;
      thumbnailUrl?: string;
      duration?: string;
      licenseCredit?: string;
      isActive?: boolean;
    },
  ) {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      UPDATE village_media
      SET
        village_id = COALESCE(${data.villageId ?? null}::uuid, village_id),
        category = COALESCE(${data.category ?? null}, category),
        title = COALESCE(${data.title ?? null}, title),
        caption = COALESCE(${data.caption ?? null}, caption),
        url = COALESCE(${data.url ?? null}, url),
        thumbnail_url = COALESCE(${data.thumbnailUrl ?? null}, thumbnail_url),
        duration = COALESCE(${data.duration ?? null}, duration),
        license_credit = COALESCE(${data.licenseCredit ?? null}, license_credit),
        is_active = COALESCE(${data.isActive ?? null}, is_active),
        updated_at = NOW()
      WHERE id = ${id}::uuid
      RETURNING id
    `;
    return rows[0] ?? null;
  }

  async deleteVillageMedia(id: string) {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      DELETE FROM village_media
      WHERE id = ${id}::uuid
      RETURNING id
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
