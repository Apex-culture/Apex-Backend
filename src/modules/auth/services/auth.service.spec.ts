import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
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
    avatarUrl: null,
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

  it('should login successfully with valid credentials', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    authRepository.findUserByEmail.mockResolvedValue({
      ...mockUser,
      passwordHash: hash,
    });
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.login({
      email: 'test@apex.local',
      password: 'Password123!',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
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
