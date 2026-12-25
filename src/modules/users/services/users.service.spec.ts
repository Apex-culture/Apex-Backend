import { NotFoundException } from '@nestjs/common';
import { UserRole, VerificationStatus } from '@prisma/client';
import { UsersRepository } from '../repositories/users.repository';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let mockRepo: jest.Mocked<UsersRepository>;

  const baseUser = {
    id: 'usr-01',
    email: 'anh@apex.vn',
    fullName: 'Nguyễn Ngọc Anh',
    role: UserRole.MEMBER,
    avatarUrl: null,
    bio: 'Yêu thích gốm truyền thống',
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    artisanProfile: null,
  };

  beforeEach(() => {
    mockRepo = {
      findAll: jest.fn(),
      findProfileById: jest.fn(),
      updateProfile: jest.fn(),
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
      role: UserRole.ARTISAN,
      artisanProfile: {
        verificationStatus: VerificationStatus.APPROVED,
        craftName: 'Gốm Thanh Hà',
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
      role: UserRole.ARTISAN,
      artisanProfile: {
        verificationStatus: VerificationStatus.APPROVED,
        craftName: 'Làm hương',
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
});
