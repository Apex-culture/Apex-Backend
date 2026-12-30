import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole, VerificationStatus } from '@prisma/client';
import { AdminRepository } from '../repositories/admin.repository';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let repo: jest.Mocked<AdminRepository>;

  beforeEach(() => {
    repo = {
      getDashboardSummary: jest.fn(),
      listUsers: jest.fn(),
      findUserById: jest.fn(),
      isProtectedRole: jest.fn((role: UserRole) => role === UserRole.ADMIN),
      updateUserStatus: jest.fn(),
      listArtisanVerifications: jest.fn(),
      findArtisanProfileById: jest.fn(),
      moderateArtisanVerification: jest.fn(),
    } as unknown as jest.Mocked<AdminRepository>;

    service = new AdminService(repo);
  });

  it('forwards search, filter, and role when listing users', async () => {
    repo.listUsers.mockResolvedValue([]);

    await service.listUsers('lan', 'PENDING', UserRole.MEMBER);

    expect(repo.listUsers).toHaveBeenCalledWith(
      'lan',
      'PENDING',
      UserRole.MEMBER,
    );
  });

  it('prevents admin from locking or changing their own account status', async () => {
    await expect(
      service.updateUserStatus('admin-1', false, 'admin-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(repo.findUserById).not.toHaveBeenCalled();
    expect(repo.updateUserStatus).not.toHaveBeenCalled();
  });

  it('prevents locking another admin account', async () => {
    repo.findUserById.mockResolvedValue({
      id: 'admin-2',
      role: UserRole.ADMIN,
      isActive: true,
    } as never);

    await expect(
      service.updateUserStatus('admin-2', false, 'admin-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when target user does not exist', async () => {
    repo.findUserById.mockResolvedValue(null);

    await expect(
      service.updateUserStatus('user-404', false, 'admin-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('locks a non-admin user account when valid', async () => {
    repo.findUserById.mockResolvedValue({
      id: 'user-2',
      role: UserRole.MEMBER,
      isActive: true,
    } as never);
    repo.updateUserStatus.mockResolvedValue({
      id: 'user-2',
      isActive: false,
    } as never);

    const updated = await service.updateUserStatus('user-2', false, 'admin-1');

    expect(repo.updateUserStatus).toHaveBeenCalledWith('user-2', false);
    expect(updated.isActive).toBe(false);
  });

  it('moderates artisan verification request from user profile', async () => {
    repo.findArtisanProfileById.mockResolvedValue({
      id: 'ap-1',
      userId: 'user-2',
    } as never);
    repo.moderateArtisanVerification.mockResolvedValue({
      artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
    } as never);

    await service.moderateArtisanVerification('ap-1', 'admin-1', {
      verificationStatus: VerificationStatus.APPROVED,
    });

    expect(repo.moderateArtisanVerification).toHaveBeenCalledWith(
      'ap-1',
      'user-2',
      'admin-1',
      VerificationStatus.APPROVED,
      undefined,
    );
  });
});
