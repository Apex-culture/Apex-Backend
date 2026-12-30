import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import { AdminRepository } from '../repositories/admin.repository';

@Injectable()
export class AdminService {
  constructor(private readonly adminRepository: AdminRepository) {}

  getDashboardSummary() {
    return this.adminRepository.getDashboardSummary();
  }

  listArtisanVerifications(status?: VerificationStatus) {
    return this.adminRepository.listArtisanVerifications(status);
  }

  listUsers(search?: string, filter?: string) {
    return this.adminRepository.listUsers(search, filter);
  }

  async updateUserStatus(userId: string, isActive: boolean) {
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
