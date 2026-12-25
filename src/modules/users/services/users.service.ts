import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRole, VerificationStatus } from '@prisma/client';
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
      fullName: user.fullName,
      role: user.role,
      avatarUrl: user.avatarUrl,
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

    const updated = await this.usersRepository.updateProfile(userId, dto);
    return this.formatProfile(updated);
  }

  async getMyPosts(userId: string) {
    return this.usersRepository.findMyPosts(userId);
  }

  async getMySaved(userId: string) {
    return this.usersRepository.findMySaved(userId);
  }
}
