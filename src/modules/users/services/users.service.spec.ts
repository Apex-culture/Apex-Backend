import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  ArtisanProofType,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { UsersRepository } from '../repositories/users.repository';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let mockRepo: jest.Mocked<UsersRepository>;

  const baseUser = {
    id: 'usr-01',
    email: 'anh@apex.vn',
    phoneNumber: '0901234567',
    fullName: 'Nguyễn Ngọc Anh',
    role: UserRole.MEMBER,
    isVerifiedArtisan: false,
    artisanTickStatus: null,
    artisanVerifiedAt: null,
    avatarUrl: null,
    coverUrl: null,
    bio: 'Yêu thích gốm truyền thống',
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    artisanProfile: null,
  };

  beforeEach(() => {
    mockRepo = {
      findAll: jest.fn(),
      findProfileById: jest.fn(),
      findByIdWithAuth: jest.fn(),
      findByEmailExcludingUser: jest.fn(),
      updateProfile: jest.fn(),
      submitArtisanVerification: jest.fn(),
      withdrawArtisanVerification: jest.fn(),
      findMyPosts: jest.fn(),
      findMySaved: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;

    usersService = new UsersService(mockRepo);
  });

  it('should return profile with isVerifiedArtisan=false for regular member', async () => {
    mockRepo.findProfileById.mockResolvedValue(baseUser);

    const profile = await usersService.getMyProfile('usr-01');
    expect(profile.fullName).toBe('Nguyễn Ngọc Anh');
    expect(profile.isVerifiedArtisan).toBe(false);
  });

  it('should return dynamic artisanLabel from registered craftType or craftName', async () => {
    mockRepo.findProfileById.mockResolvedValue({
      ...baseUser,
      role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: VerificationStatus.APPROVED,
      artisanVerifiedAt: new Date('2026-12-02T00:00:00.000Z'),
      artisanProfile: {
        id: 'ap-1',
        verificationStatus: VerificationStatus.APPROVED,
        craftName: 'Gốm Thanh Hà',
        craftVillageId: null,
        craftVillage: null,
        yearsOfExperience: null,
        proofType: ArtisanProofType.WORKSHOP_PHOTO,
        workshopAddress: null,
        businessLicenseNumber: null,
        businessLicenseUrl: null,
        rejectionReason: null,
        verifiedAt: new Date('2026-12-02T00:00:00.000Z'),
        craftType: {
          id: 'ct-1',
          name: 'Gốm',
          slug: 'gom',
        },
      },
    });

    const profile = await usersService.getMyProfile('usr-01');
    expect(profile.isVerifiedArtisan).toBe(true);
    expect(profile.craftTypeName).toBe('Gốm');
    expect(profile.craftName).toBe('Gốm Thanh Hà');
    expect(profile.artisanLabel).toBe('Nghệ nhân làm gốm');
  });

  it('should format craftName starting with làm into Nghệ nhân làm ...', async () => {
    mockRepo.findProfileById.mockResolvedValue({
      ...baseUser,
      role: UserRole.MEMBER,
      isVerifiedArtisan: true,
      artisanTickStatus: VerificationStatus.APPROVED,
      artisanVerifiedAt: new Date('2026-12-02T00:00:00.000Z'),
      artisanProfile: {
        id: 'ap-2',
        verificationStatus: VerificationStatus.APPROVED,
        craftName: 'Làm hương',
        craftVillageId: null,
        craftVillage: null,
        yearsOfExperience: null,
        proofType: ArtisanProofType.WORKSHOP_PHOTO,
        workshopAddress: null,
        businessLicenseNumber: null,
        businessLicenseUrl: null,
        rejectionReason: null,
        verifiedAt: new Date('2026-12-02T00:00:00.000Z'),
        craftType: null,
      },
    });

    const profile = await usersService.getMyProfile('usr-01');
    expect(profile.artisanLabel).toBe('Nghệ nhân làm hương');
  });

  it('should throw NotFoundException when user does not exist', async () => {
    mockRepo.findProfileById.mockResolvedValue(null);
    await expect(usersService.getMyProfile('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should update display name, avatar, and bio', async () => {
    mockRepo.findProfileById.mockResolvedValue(baseUser);
    mockRepo.updateProfile.mockResolvedValue({
      ...baseUser,
      fullName: 'Ngọc AnhUpdated',
      bio: 'Khám phá làng nghề Việt',
      avatarUrl: 'https://example.com/a.jpg',
    });

    const updated = await usersService.updateMyProfile('usr-01', {
      fullName: 'Ngọc AnhUpdated',
      bio: 'Khám phá làng nghề Việt',
      avatarUrl: 'https://example.com/a.jpg',
    });

    expect(updated.fullName).toBe('Ngọc AnhUpdated');
    expect(updated.bio).toBe('Khám phá làng nghề Việt');
    expect(updated.avatarUrl).toBe('https://example.com/a.jpg');
  });

  it('should throw ConflictException when changing email to an already used email', async () => {
    mockRepo.findProfileById.mockResolvedValue(baseUser);
    mockRepo.findByEmailExcludingUser.mockResolvedValue({ id: 'usr-02' });

    await expect(
      usersService.updateMyProfile('usr-01', { email: 'taken@apex.vn' }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw BadRequestException when newPassword is provided without currentPassword', async () => {
    mockRepo.findProfileById.mockResolvedValue(baseUser);

    await expect(
      usersService.updateMyProfile('usr-01', { newPassword: 'NewPassword123' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should hash and update password when currentPassword matches', async () => {
    const oldHash = await bcrypt.hash('OldPassword123', 4);
    mockRepo.findProfileById.mockResolvedValue(baseUser);
    mockRepo.findByIdWithAuth.mockResolvedValue({
      id: 'usr-01',
      email: 'anh@apex.vn',
      passwordHash: oldHash,
    });
    mockRepo.updateProfile.mockResolvedValue({
      ...baseUser,
      email: 'anh.new@apex.vn',
    });

    const updated = await usersService.updateMyProfile('usr-01', {
      email: 'anh.new@apex.vn',
      currentPassword: 'OldPassword123',
      newPassword: 'NewPassword123',
    });

    expect(updated.email).toBe('anh.new@apex.vn');
    expect(mockRepo.updateProfile).toHaveBeenCalledWith(
      'usr-01',
      expect.objectContaining({
        email: 'anh.new@apex.vn',
        passwordHash: expect.any(String),
      }),
    );
  });

  it('should block overwriting artisan verification while PENDING', async () => {
    mockRepo.findProfileById.mockResolvedValue({
      ...baseUser,
      artisanTickStatus: VerificationStatus.PENDING,
    });

    await expect(
      usersService.requestArtisanVerification('usr-01', {
        phoneNumber: '0905412868',
        craftVillageType: 'Làng gốm Thanh Hà',
        proofType: ArtisanProofType.WORKSHOP_PHOTO,
        businessLicenseUrl: 'xuong.jpg',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should withdraw a PENDING artisan verification request', async () => {
    mockRepo.findProfileById.mockResolvedValue({
      ...baseUser,
      artisanTickStatus: VerificationStatus.PENDING,
    });
    mockRepo.withdrawArtisanVerification.mockResolvedValue({
      ...baseUser,
      artisanTickStatus: null,
      isVerifiedArtisan: false,
      artisanProfile: null,
    });

    const result = await usersService.withdrawArtisanVerification('usr-01');
    expect(result.artisanTickStatus).toBeNull();
    expect(mockRepo.withdrawArtisanVerification).toHaveBeenCalledWith('usr-01');
  });
});
