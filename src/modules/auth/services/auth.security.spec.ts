import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma, UserRole, VerificationStatus } from '@prisma/client';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import configuration from '../../../config/configuration';
import { LoginDto } from '../dto/login.dto';
import { RegisterAccountType, RegisterDto } from '../dto/register.dto';
import { AuthRepository } from '../repositories/auth.repository';
import { JwtStrategy } from '../strategies/jwt.strategy';
import { AuthService } from './auth.service';

describe('Auth Security Tests', () => {
  let service: AuthService;
  let authRepository: jest.Mocked<AuthRepository>;
  let jwtService: jest.Mocked<JwtService>;
  let jwtStrategy: JwtStrategy;

  const baseUser = {
    id: 'user-sec-1',
    email: 'member@apex.vn',
    phoneNumber: null,
    passwordHash: 'hashed',
    fullName: 'Security Test User',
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
    const configService = {
      get: jest.fn((key: string) => {
        const map: Record<string, string> = {
          'jwt.secret': 'test-access-secret-at-least-32-chars-long',
          'jwt.refreshSecret': 'test-refresh-secret-at-least-32-chars-long',
          'jwt.refreshExpiresIn': '7d',
        };
        return map[key];
      }),
    };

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
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get(AuthService);
    authRepository = module.get(AuthRepository);
    jwtService = module.get(JwtService);
    jwtStrategy = new JwtStrategy(configService as unknown as ConfigService);
  });

  it('rejects password longer than 72 bytes on RegisterDto (bcrypt truncation/DoS)', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'test@apex.vn',
      password: 'A'.repeat(73),
      fullName: 'Test User',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'password')).toBe(true);
  });

  it('rejects password longer than 72 bytes on LoginDto', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'test@apex.vn',
      password: 'B'.repeat(100),
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'password')).toBe(true);
  });

  it('trims and lowercases email on DTO transformation', async () => {
    const dto = plainToInstance(LoginDto, {
      email: '  USER@APEX.VN  ',
      password: 'StrongPassword123',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.email).toBe('user@apex.vn');
  });

  it('enforces single MEMBER role and unverified artisan tick on registration', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    authRepository.createUser.mockResolvedValue({
      ...baseUser,
      artisanTickStatus: VerificationStatus.PENDING,
      isVerifiedArtisan: false,
    });
    jwtService.signAsync
      .mockResolvedValueOnce('access-tok')
      .mockResolvedValueOnce('refresh-tok');

    const res = await service.register({
      email: 'artisan@apex.vn',
      password: 'StrongPassword123!',
      fullName: 'Nghệ nhân Test',
      accountType: RegisterAccountType.ARTISAN,
      phoneNumber: '0905123456',
      craftVillageType: 'Gốm Thanh Hà',
      businessLicenseUrl: 'license.jpg',
    });

    expect(res.user.role).toBe(UserRole.MEMBER);
    expect(res.user.isVerifiedArtisan).toBe(false);
    expect(res.user.artisanTickStatus).toBe(VerificationStatus.PENDING);
  });

  it('handles duplicate email race condition (Prisma P2002) with 409 ConflictException', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    authRepository.createUser.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.19.3',
      }),
    );

    await expect(
      service.register({
        email: 'race@apex.vn',
        password: 'StrongPassword123!',
        fullName: 'Race User',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects refresh token used as access token in JwtStrategy', () => {
    expect(() =>
      jwtStrategy.validate({
        sub: baseUser.id,
        email: baseUser.email,
        role: baseUser.role,
        tokenType: 'refresh',
      }),
    ).toThrow(UnauthorizedException);
  });

  it('rejects access token used at refresh endpoint', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: baseUser.id,
      email: baseUser.email,
      role: baseUser.role,
      tokenType: 'access',
    });

    await expect(service.refresh({ refreshToken: 'access-as-refresh' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('signs access and refresh tokens with explicit tokenType claims', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    authRepository.createUser.mockResolvedValue(baseUser);
    jwtService.signAsync
      .mockResolvedValueOnce('access-tok')
      .mockResolvedValueOnce('refresh-tok');

    await service.register({
      email: 'tokens@apex.vn',
      password: 'StrongPassword123!',
      fullName: 'Token User',
    });

    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ tokenType: 'access' }),
    );
    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ tokenType: 'refresh' }),
      expect.any(Object),
    );
  });

  it('throws on production boot when JWT secrets are missing or placeholders', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    const prevRefresh = process.env.JWT_REFRESH_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'change_this_secret';
      process.env.JWT_REFRESH_SECRET = 'change_this_refresh_secret';
      expect(() => configuration()).toThrow(/JWT_SECRET/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.JWT_SECRET = prevSecret;
      process.env.JWT_REFRESH_SECRET = prevRefresh;
    }
  });
});
