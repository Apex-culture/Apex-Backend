import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import { QueryAdminUsersDto } from '../dto/query-admin-users.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { AdminRepository } from '../repositories/admin.repository';

@Injectable()
export class AdminService {
  constructor(private readonly adminRepository: AdminRepository) {}

  getDashboardSummary() {
    return this.adminRepository.getDashboardSummary();
  }

  listUsers(query: QueryAdminUsersDto) {
    return this.adminRepository.findUsers(query);
  }

  async updateUserActiveStatus(
    targetUserId: string,
    currentAdminId: string,
    dto: UpdateUserStatusDto,
  ) {
    if (targetUserId === currentAdminId) {
      throw new BadRequestException(
        'Không thể tự khóa hoặc thay đổi trạng thái tài khoản của chính mình',
      );
    }

    const user = await this.adminRepository.findUserById(targetUserId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    return this.adminRepository.updateUserStatus(targetUserId, dto.isActive);
  }

  async moderateUserArtisan(
    targetUserId: string,
    currentAdminId: string,
    dto: ModerateArtisanDto,
  ) {
    const user = await this.adminRepository.findUserById(targetUserId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (
      dto.verificationStatus === VerificationStatus.REJECTED &&
      !dto.rejectionReason?.trim()
    ) {
      throw new BadRequestException(
        'Vui lòng nhập lý do từ chối hồ sơ nghệ nhân',
      );
    }

    if (
      !user.artisanProfile &&
      dto.verificationStatus !== VerificationStatus.APPROVED
    ) {
      throw new BadRequestException(
        'Người dùng chưa gửi hồ sơ đăng ký nghệ nhân',
      );
    }

    return this.adminRepository.moderateArtisanApplication(
      targetUserId,
      currentAdminId,
      dto,
      user.role,
      Boolean(user.artisanProfile),
    );
  }
}
