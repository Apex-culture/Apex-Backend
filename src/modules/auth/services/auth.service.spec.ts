import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole, VerificationStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { RegisterAccountType } from '../dto/register.dto';
import { AuthRepository } from '../repositories/auth.repository';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let authRepository: jest.Mocked<AuthRepository>;
  let jwtService: jest.Mocked<JwtService>;

  const mockUser = {
    id: 'user-uuid-1',
    email: 'test@apex.local',
    phoneNumber: null,
    passwordHash: 'hashed-password',
    fullName: 'Test User',
    role: UserRole.MEMBER,
    isVerifiedArtisan: false,
    artisanTickStatus: null,
    artisanVerifiedAt: null,
    avatarUrl: null,
    coverUrl: null,
    bio: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AuthRepository,
          useValue: {
            findUserByEmail: jest.fn(),
            findUserById: jest.fn(),
            createUser: jest.fn(),
            findVillageByIdOrSlug: jest.fn(),
            createRefreshToken: jest.fn(),
            findRefreshTokenByHash: jest.fn(),
            revokeRefreshToken: jest.fn(),
            revokeAllUserRefreshTokens: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
            verifyAsync: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, string> = {
                'jwt.refreshSecret': 'test-refresh-secret',
                'jwt.refreshExpiresIn': '7d',
              };
              return map[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    authRepository = module.get(AuthRepository);
    jwtService = module.get(JwtService);
  });

  it('should register a new user and issue access & refresh tokens', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    authRepository.createUser.mockResolvedValue(mockUser);
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.register({
      email: 'test@apex.local',
      password: 'Password123!',
      fullName: 'Test User',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.user.email).toBe('test@apex.local');
    expect(authRepository.createRefreshToken).toHaveBeenCalledTimes(1);
  });

  it('should register an artisan applicant with MEMBER role and PENDING artisanProfile', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    authRepository.createUser.mockResolvedValue({
      ...mockUser,
      phoneNumber: '0905 412 868',
      bio: 'Nghệ nhân làm gốm',
      artisanProfile: {
        id: 'artisan-profile-uuid-1',
        userId: mockUser.id,
        craftTypeId: null,
        craftVillageId: null,
        craftName: 'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)',
        yearsOfExperience: null,
        workshopAddress: null,
        proofType: 'WORKSHOP_PHOTO',
        businessLicenseNumber: null,
        businessLicenseUrl: 'giay-phep-ho-kinh-doanh-gom.jpg',
        verificationStatus: VerificationStatus.PENDING,
        rejectionReason: null,
        verifiedAt: null,
        verifiedById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.register({
      email: 'gom.tranbay@thanhha.vn',
      password: 'Password123!',
      fullName: 'Trần Văn Bảy',
      accountType: RegisterAccountType.ARTISAN,
      phoneNumber: '0905 412 868',
      craftVillageType: 'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)',
      artisanTitle: 'Nghệ nhân làm gốm',
      businessLicenseUrl: 'giay-phep-ho-kinh-doanh-gom.jpg',
    });

    expect(result.user.role).toBe(UserRole.MEMBER);
    expect(result.user.artisanProfile?.verificationStatus).toBe(
      VerificationStatus.PENDING,
    );
    expect(result.user.artisanProfile?.craftName).toBe(
      'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)',
    );
    expect(authRepository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        phoneNumber: '0905 412 868',
        bio: 'Nghệ nhân làm gốm',
        artisanProfile: {
          create: expect.objectContaining({
            craftName: 'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)',
            businessLicenseUrl: 'giay-phep-ho-kinh-doanh-gom.jpg',
            verificationStatus: VerificationStatus.PENDING,
          }),
        },
      }),
    );
  });

  it('should throw ConflictException when registering an existing email', async () => {
    authRepository.findUserByEmail.mockResolvedValue(mockUser);

    await expect(
      service.register({
        email: 'test@apex.local',
        password: 'Password123!',
        fullName: 'Test User',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should login successfully with valid credentials and return user role', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    authRepository.findUserByEmail.mockResolvedValue({
      ...mockUser,
      role: UserRole.ADMIN,
      passwordHash: hash,
    });
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.login({
      email: '  TEST@APEX.LOCAL ',
      password: 'Password123!',
    });

    expect(authRepository.findUserByEmail).toHaveBeenCalledWith(
      'test@apex.local',
    );
    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.user.role).toBe(UserRole.ADMIN);
  });

  it('should throw UnauthorizedException when login email does not exist', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'missing@apex.local',
        password: 'Password123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException when login password is incorrect', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    authRepository.findUserByEmail.mockResolvedValue({
      ...mockUser,
      passwordHash: hash,
    });

    await expect(
      service.login({
        email: 'test@apex.local',
        password: 'WrongPassword123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException when user account is inactive', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    authRepository.findUserByEmail.mockResolvedValue({
      ...mockUser,
      isActive: false,
      passwordHash: hash,
    });

    await expect(
      service.login({
        email: 'test@apex.local',
        password: 'Password123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should revoke specific refresh token on logout when refreshToken is provided', async () => {
    authRepository.findRefreshTokenByHash.mockResolvedValue({
      id: 'rt-1',
      userId: mockUser.id,
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: null,
      createdAt: new Date(),
    });

    const result = await service.logout(mockUser.id, {
      refreshToken: 'valid-refresh-token',
    });

    expect(result).toEqual({ revoked: true });
    expect(authRepository.revokeRefreshToken).toHaveBeenCalledWith('rt-1');
    expect(authRepository.revokeAllUserRefreshTokens).not.toHaveBeenCalled();
  });

  it('should revoke all user refresh tokens on logout when refreshToken is omitted', async () => {
    const result = await service.logout(mockUser.id);

    expect(result).toEqual({ revoked: true });
    expect(authRepository.revokeAllUserRefreshTokens).toHaveBeenCalledWith(
      mockUser.id,
    );
  });

  it('should return current user profile on getMe', async () => {
    authRepository.findUserById.mockResolvedValue({
      ...mockUser,
      role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: VerificationStatus.APPROVED,
    });

    const result = await service.getMe(mockUser.id);

    expect(result.id).toBe(mockUser.id);
    expect(result.role).toBe(UserRole.MEMBER);
    expect(result.isVerifiedArtisan).toBe(true);
  });

  it('should revoke all user refresh tokens if a revoked refresh token is reused', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: mockUser.id,
      email: mockUser.email,
      role: mockUser.role,
    });
    authRepository.findRefreshTokenByHash.mockResolvedValue({
      id: 'rt-1',
      userId: mockUser.id,
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: new Date(),
      createdAt: new Date(),
    });

    await expect(
      service.refresh({ refreshToken: 'reused-token' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(authRepository.revokeAllUserRefreshTokens).toHaveBeenCalledWith(
      mockUser.id,
    );
  });
});
