import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, VerificationStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { LoginDto } from '../dto/login.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { RegisterAccountType, RegisterDto } from '../dto/register.dto';
import {
  AuthRepository,
  UserWithArtisanProfile,
} from '../repositories/auth.repository';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.authRepository.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const isArtisanRequest = dto.accountType === RegisterAccountType.ARTISAN;

    let craftVillageId: string | null = null;
    let craftTypeId: string | null = dto.craftTypeId ?? null;

    if (isArtisanRequest && (dto.craftVillageId || dto.craftVillageSlug)) {
      const village = await this.authRepository.findVillageByIdOrSlug(
        dto.craftVillageId,
        dto.craftVillageSlug,
      );
      if (village) {
        craftVillageId = village.id;
        craftTypeId = craftTypeId ?? village.craftTypeId;
      }
    }

    const craftName =
      dto.craftVillageType?.trim() || dto.artisanTitle?.trim() || 'Nghệ nhân';

    let user: UserWithArtisanProfile;
    try {
      user = await this.authRepository.createUser({
        email: normalizedEmail,
        passwordHash,
        fullName: dto.fullName.trim(),
        phoneNumber: dto.phoneNumber?.trim() || null,
        bio: isArtisanRequest ? dto.artisanTitle?.trim() || null : null,
        // Single user role: everyone registers as MEMBER.
        // Submitting the Artisan verification form sets artisanTickStatus = PENDING
        // and grants the verified Artisan tick (isVerifiedArtisan = true) once approved by Admin.
        role: UserRole.MEMBER,
        isVerifiedArtisan: false,
        artisanTickStatus: isArtisanRequest ? VerificationStatus.PENDING : null,
        artisanVerifiedAt: null,
        ...(isArtisanRequest
          ? {
              artisanProfile: {
                create: {
                  craftName,
                  craftVillageId,
                  craftTypeId,
                  workshopAddress: dto.workshopAddress?.trim() || null,
                  businessLicenseNumber:
                    dto.businessLicenseNumber?.trim() || null,
                  businessLicenseUrl: dto.businessLicenseUrl?.trim() || null,
                  verificationStatus: VerificationStatus.PENDING,
                },
              },
            }
          : {}),
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }

    return this.issueTokenPair(user);
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(normalizedEmail);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokenPair(user);
  }

  async refresh(dto: RefreshTokenDto) {
    const refreshSecret =
      this.configService.get<string>('jwt.refreshSecret') ||
      'change_this_refresh_secret';

    let payload: JwtPayload & { tokenType?: string };
    try {
      payload = await this.jwtService.verifyAsync<
        JwtPayload & { tokenType?: string }
      >(dto.refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.tokenType && payload.tokenType !== 'refresh') {
      throw new UnauthorizedException('Invalid token type for refresh');
    }

    const tokenHash = this.hashToken(dto.refreshToken);
    const storedToken =
      await this.authRepository.findRefreshTokenByHash(tokenHash);

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (storedToken.revokedAt) {
      // Reuse of a revoked token indicates potential token theft: revoke all active sessions
      await this.authRepository.revokeAllUserRefreshTokens(storedToken.userId);
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = await this.authRepository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    await this.authRepository.revokeRefreshToken(storedToken.id);
    return this.issueTokenPair(user);
  }

  async logout(userId: string, dto?: LogoutDto) {
    const refreshToken = dto?.refreshToken?.trim();
    if (!refreshToken) {
      await this.authRepository.revokeAllUserRefreshTokens(userId);
      return { revoked: true };
    }

    const tokenHash = this.hashToken(refreshToken);
    const storedToken =
      await this.authRepository.findRefreshTokenByHash(tokenHash);

    if (
      storedToken &&
      storedToken.userId === userId &&
      !storedToken.revokedAt
    ) {
      await this.authRepository.revokeRefreshToken(storedToken.id);
    }

    return { revoked: true };
  }

  async getMe(userId: string) {
    const user = await this.authRepository.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.mapAuthUser(user);
  }

  private mapAuthUser(user: UserWithArtisanProfile) {
    const isVerifiedArtisan =
      user.isVerifiedArtisan ||
      user.role === UserRole.ARTISAN ||
      user.artisanProfile?.verificationStatus === VerificationStatus.APPROVED;
    const artisanTickStatus =
      user.artisanTickStatus ??
      user.artisanProfile?.verificationStatus ??
      (isVerifiedArtisan ? VerificationStatus.APPROVED : null);

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber ?? null,
      role: user.role,
      isVerifiedArtisan,
      artisanTickStatus,
      artisanVerifiedAt:
        user.artisanVerifiedAt ?? user.artisanProfile?.verifiedAt ?? null,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      artisanProfile: user.artisanProfile
        ? {
            id: user.artisanProfile.id,
            craftName: user.artisanProfile.craftName,
            craftVillageId: user.artisanProfile.craftVillageId,
            craftTypeId: user.artisanProfile.craftTypeId,
            workshopAddress: user.artisanProfile.workshopAddress,
            businessLicenseNumber: user.artisanProfile.businessLicenseNumber,
            businessLicenseUrl: user.artisanProfile.businessLicenseUrl,
            verificationStatus: user.artisanProfile.verificationStatus,
            rejectionReason: user.artisanProfile.rejectionReason,
            verifiedAt: user.artisanProfile.verifiedAt,
          }
        : null,
    };
  }

  private async issueTokenPair(user: UserWithArtisanProfile) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const refreshSecret =
      this.configService.get<string>('jwt.refreshSecret') ||
      'change_this_refresh_secret';
    const refreshExpiresIn =
      this.configService.get<string>('jwt.refreshExpiresIn') || '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ ...payload, tokenType: 'access' }),
      this.jwtService.signAsync(
        { ...payload, tokenType: 'refresh' },
        {
          secret: refreshSecret,
          expiresIn: refreshExpiresIn as
            `${number}${'s' | 'm' | 'h' | 'd'}` | number,
          jwtid: randomUUID(),
        },
      ),
    ]);

    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = this.computeExpiryDate(refreshExpiresIn);
    await this.authRepository.createRefreshToken(user.id, tokenHash, expiresAt);

    return {
      accessToken,
      refreshToken,
      user: this.mapAuthUser(user),
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private computeExpiryDate(duration: string): Date {
    const match = /^(\d+)([smhd])$/.exec(duration);
    const now = Date.now();
    if (!match) {
      return new Date(now + 7 * 24 * 60 * 60 * 1000);
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return new Date(now + value * multipliers[unit]);
  }
}
