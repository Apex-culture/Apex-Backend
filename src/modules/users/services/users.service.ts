import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ArtisanProofType,
  PostStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { RequestArtisanVerificationDto } from '../dto/request-artisan-verification.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UsersRepository } from '../repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  findAll() {
    return this.usersRepository.findAll();
  }

  private formatArtisanLabel(craftSource?: string | null): string {
    const trimmed = craftSource?.trim();
    if (!trimmed) {
      return 'Nghệ nhân xác thực';
    }
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('nghệ nhân')) {
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    }
    if (lower.startsWith('làm ')) {
      return `Nghệ nhân ${lower}`;
    }
    return `Nghệ nhân làm ${lower}`;
  }

  private formatProfile(
    user: NonNullable<Awaited<ReturnType<UsersRepository['findProfileById']>>>,
  ) {
    const isVerifiedArtisan =
      user.isVerifiedArtisan ||
      user.role === UserRole.ARTISAN ||
      user.artisanProfile?.verificationStatus === VerificationStatus.APPROVED;
    const artisanTickStatus =
      user.artisanTickStatus ??
      user.artisanProfile?.verificationStatus ??
      (isVerifiedArtisan ? VerificationStatus.APPROVED : null);
    const craftTypeName = user.artisanProfile?.craftType?.name ?? null;
    const craftName = user.artisanProfile?.craftName ?? null;
    const artisanLabel = isVerifiedArtisan
      ? this.formatArtisanLabel(craftTypeName ?? craftName)
      : null;

    return {
      id: user.id,
      email: user.email,
      phoneNumber: user.phoneNumber,
      fullName: user.fullName,
      role: user.role,
      avatarUrl: user.avatarUrl,
      coverUrl: user.coverUrl,
      bio: user.bio,
      isActive: user.isActive,
      isVerifiedArtisan,
      artisanTickStatus,
      artisanVerifiedAt:
        user.artisanVerifiedAt ?? user.artisanProfile?.verifiedAt ?? null,
      craftTypeName,
      craftName,
      artisanLabel,
      artisanProfile: user.artisanProfile
        ? {
            id: user.artisanProfile.id,
            craftName: user.artisanProfile.craftName,
            craftVillageId: user.artisanProfile.craftVillageId,
            craftVillage: user.artisanProfile.craftVillage,
            yearsOfExperience: user.artisanProfile.yearsOfExperience,
            proofType: user.artisanProfile.proofType,
            workshopAddress: user.artisanProfile.workshopAddress,
            businessLicenseNumber: user.artisanProfile.businessLicenseNumber,
            businessLicenseUrl: user.artisanProfile.businessLicenseUrl,
            verificationStatus: user.artisanProfile.verificationStatus,
            rejectionReason: user.artisanProfile.rejectionReason,
            verifiedAt: user.artisanProfile.verifiedAt,
          }
        : null,
      createdAt: user.createdAt,
    };
  }

  async requestArtisanVerification(
    userId: string,
    dto: RequestArtisanVerificationDto,
  ) {
    const existing = await this.usersRepository.findProfileById(userId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }

    if (
      existing.isVerifiedArtisan ||
      existing.artisanTickStatus === VerificationStatus.APPROVED ||
      existing.artisanProfile?.verificationStatus ===
        VerificationStatus.APPROVED
    ) {
      throw new ConflictException(
        'Tài khoản của bạn đã được xác thực tick Nghệ nhân.',
      );
    }

    if (
      existing.artisanTickStatus === VerificationStatus.PENDING ||
      existing.artisanProfile?.verificationStatus === VerificationStatus.PENDING
    ) {
      throw new ConflictException(
        'Hồ sơ đang chờ Admin xét duyệt. Vui lòng rút lại yêu cầu trước khi gửi bản mới.',
      );
    }

    const updated = await this.usersRepository.submitArtisanVerification(
      userId,
      {
        phoneNumber: dto.phoneNumber.trim(),
        craftName: dto.craftVillageType.trim(),
        artisanTitle: dto.artisanTitle?.trim(),
        yearsOfExperience: dto.yearsOfExperience ?? null,
        craftVillageId: dto.craftVillageId ?? null,
        craftTypeId: dto.craftTypeId ?? null,
        workshopAddress: dto.workshopAddress?.trim() || null,
        proofType: dto.proofType ?? ArtisanProofType.WORKSHOP_PHOTO,
        businessLicenseNumber: dto.businessLicenseNumber?.trim() || null,
        businessLicenseUrl: dto.businessLicenseUrl.trim(),
      },
    );

    return this.formatProfile(updated);
  }

  async withdrawArtisanVerification(userId: string) {
    const existing = await this.usersRepository.findProfileById(userId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }

    if (
      existing.artisanTickStatus !== VerificationStatus.PENDING &&
      existing.artisanProfile?.verificationStatus !== VerificationStatus.PENDING
    ) {
      throw new BadRequestException(
        'Hiện không có hồ sơ đang chờ duyệt để rút lại.',
      );
    }

    const updated =
      await this.usersRepository.withdrawArtisanVerification(userId);
    return this.formatProfile(updated);
  }

  async getMyProfile(userId: string) {
    const user = await this.usersRepository.findProfileById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }
    return this.formatProfile(user);
  }

  async updateMyProfile(userId: string, dto: UpdateUserDto) {
    const existing = await this.usersRepository.findProfileById(userId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }

    if (dto.email && dto.email !== existing.email.toLowerCase()) {
      const emailTaken = await this.usersRepository.findByEmailExcludingUser(
        dto.email,
        userId,
      );
      if (emailTaken) {
        throw new ConflictException(
          'Email này đã được sử dụng bởi tài khoản khác.',
        );
      }
    }

    let passwordHash: string | undefined;
    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới.',
        );
      }
      const authUser = await this.usersRepository.findByIdWithAuth(userId);
      if (!authUser) {
        throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
      }
      const isMatch = await bcrypt.compare(
        dto.currentPassword,
        authUser.passwordHash,
      );
      if (!isMatch) {
        throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
      }
      passwordHash = await bcrypt.hash(dto.newPassword, 10);
    }

    const updated = await this.usersRepository.updateProfile(userId, {
      fullName: dto.fullName,
      email: dto.email,
      phoneNumber: dto.phoneNumber,
      avatarUrl: dto.avatarUrl,
      coverUrl: dto.coverUrl,
      bio: dto.bio,
      passwordHash,
    });
    return this.formatProfile(updated);
  }

  async getMyPosts(userId: string, status?: PostStatus) {
    return this.usersRepository.findMyPosts(userId, status);
  }

  async getMyPostById(userId: string, postId: string) {
    const post = await this.usersRepository.findMyPostById(userId, postId);
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết của bạn.');
    }
    return post;
  }

  async getMySaved(userId: string) {
    return this.usersRepository.findMySaved(userId);
  }
}
