import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MediaType, UserRole, VerificationStatus } from '@prisma/client';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import {
  CreateAdminVillageDto,
  UpdateAdminVillageDto,
} from '../dto/admin-village.dto';
import {
  CreateAdminVillageMediaDto,
  UpdateAdminVillageMediaDto,
} from '../dto/admin-village-media.dto';
import { AdminRepository } from '../repositories/admin.repository';

function toSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '') || null;
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return parsed.pathname.replace('/embed/', '') || null;
    }
    return parsed.searchParams.get('v');
  } catch {
    return null;
  }
}

@Injectable()
export class AdminService {
  constructor(private readonly adminRepository: AdminRepository) {}

  getDashboardSummary() {
    return this.adminRepository.getDashboardSummary();
  }

  listArtisanVerifications(status?: VerificationStatus) {
    return this.adminRepository.listArtisanVerifications(status);
  }

  listUsers(search?: string, filter?: string, role?: UserRole) {
    return this.adminRepository.listUsers(search, filter, role);
  }

  async updateUserStatus(
    userId: string,
    isActive: boolean,
    currentAdminId?: string,
  ) {
    if (currentAdminId && userId === currentAdminId) {
      throw new ForbiddenException(
        'Không thể tự khóa hoặc thay đổi trạng thái tài khoản của chính mình.',
      );
    }
    const existing = await this.adminRepository.findUserById(userId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy người dùng.');
    }
    if (this.adminRepository.isProtectedRole(existing.role) && !isActive) {
      throw new ForbiddenException('Không thể khóa tài khoản Quản trị viên.');
    }
    return this.adminRepository.updateUserStatus(existing.id, isActive);
  }

  listVillageMedia(mediaType?: 'IMAGE' | 'VIDEO', villageId?: string) {
    return this.adminRepository.listVillageMedia(mediaType, villageId);
  }

  async updateVillageMediaStatus(id: string, isActive: boolean) {
    const updated = await this.adminRepository.updateVillageMediaStatus(
      id,
      isActive,
    );
    if (!updated) {
      throw new NotFoundException('Không tìm thấy tư liệu làng nghề.');
    }
    return updated;
  }

  listCraftTypes() {
    return this.adminRepository.listCraftTypes();
  }

  createVillage(dto: CreateAdminVillageDto) {
    const slug = dto.slug?.trim() || toSlug(dto.name);
    return this.adminRepository.createVillage({
      ...dto,
      name: dto.name.trim(),
      slug,
      province: dto.province.trim(),
      address: dto.address.trim(),
    });
  }

  async updateVillage(id: string, dto: UpdateAdminVillageDto) {
    const existing = await this.adminRepository.findVillageById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy làng nghề.');
    }
    return this.adminRepository.updateVillage(id, dto);
  }

  async deleteVillage(id: string) {
    const existing = await this.adminRepository.findVillageById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy làng nghề.');
    }
    return this.adminRepository.softDeleteVillage(id);
  }

  async createVillageMedia(dto: CreateAdminVillageMediaDto) {
    const village = await this.adminRepository.findVillageById(dto.villageId);
    if (!village) {
      throw new NotFoundException('Không tìm thấy làng nghề.');
    }
    const ytId =
      dto.mediaType === MediaType.VIDEO ? extractYouTubeId(dto.url) : null;
    const thumbnailUrl =
      dto.thumbnailUrl?.trim() ||
      (ytId
        ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
        : dto.mediaType === MediaType.IMAGE
          ? dto.url.trim()
          : null);
    const platform = dto.platform?.trim() || (ytId ? 'YouTube' : 'Cloudinary');

    return this.adminRepository.createVillageMedia({
      villageId: dto.villageId,
      mediaType: dto.mediaType,
      category: dto.category?.trim() || 'overview',
      title: dto.title?.trim() || null,
      caption: dto.caption?.trim() || null,
      url: dto.url.trim(),
      thumbnailUrl,
      platform,
      duration: dto.duration?.trim() || null,
      sourceName: dto.sourceName?.trim() || platform,
      licenseCredit: dto.licenseCredit?.trim() || null,
      isActive: dto.isActive ?? true,
    });
  }

  async updateVillageMedia(id: string, dto: UpdateAdminVillageMediaDto) {
    const updated = await this.adminRepository.updateVillageMedia(id, dto);
    if (!updated) {
      throw new NotFoundException('Không tìm thấy tư liệu làng nghề.');
    }
    return updated;
  }

  async deleteVillageMedia(id: string) {
    const deleted = await this.adminRepository.deleteVillageMedia(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy tư liệu làng nghề.');
    }
    return { deleted: true, id: deleted.id };
  }

  async moderateArtisanVerification(
    artisanProfileId: string,
    adminId: string,
    dto: ModerateArtisanDto,
  ) {
    const existing =
      await this.adminRepository.findArtisanProfileById(artisanProfileId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ xác thực Nghệ nhân.');
    }

    return this.adminRepository.moderateArtisanVerification(
      existing.id,
      existing.userId,
      adminId,
      dto.verificationStatus,
      dto.rejectionReason,
    );
  }
}
