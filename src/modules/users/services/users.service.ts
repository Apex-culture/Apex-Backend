import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, UserRole, VerificationStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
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
      user.role === UserRole.ARTISAN ||
      user.artisanProfile?.verificationStatus === VerificationStatus.APPROVED;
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
      craftTypeName,
      craftName,
      artisanLabel,
      createdAt: user.createdAt,
    };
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

  async getMyShares(userId: string) {
    return this.usersRepository.findMyShares(userId);
  }
}
