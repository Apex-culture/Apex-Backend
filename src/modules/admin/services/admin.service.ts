import { Injectable, NotFoundException } from '@nestjs/common';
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
