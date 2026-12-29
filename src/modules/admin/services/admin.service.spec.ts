import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserRole, VerificationStatus } from '@prisma/client';
import { AdminRepository } from '../repositories/admin.repository';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let repo: jest.Mocked<AdminRepository>;

  beforeEach(() => {
    repo = {
      getDashboardSummary: jest.fn(),
      findUsers: jest.fn(),
      findUserById: jest.fn(),
      updateUserStatus: jest.fn(),
      moderateArtisanApplication: jest.fn(),
    } as unknown as jest.Mocked<AdminRepository>;

    service = new AdminService(repo);
  });

  it('forwards query parameters when listing users', async () => {
    const query = { search: 'lan', role: UserRole.MEMBER, page: 1, limit: 20 };
    repo.findUsers.mockResolvedValue({
      items: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });

    const result = await service.listUsers(query);

    expect(repo.findUsers).toHaveBeenCalledWith(query);
    expect(result.meta.total).toBe(0);
  });

  it('prevents admin from locking or changing their own account status', async () => {
    await expect(
      service.updateUserActiveStatus('admin-1', 'admin-1', { isActive: false }),
    ).rejects.toThrow(BadRequestException);

    expect(repo.findUserById).not.toHaveBeenCalled();
    expect(repo.updateUserStatus).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when updating status of missing user', async () => {
    repo.findUserById.mockResolvedValue(null);

    await expect(
      service.updateUserActiveStatus('user-404', 'admin-1', {
        isActive: false,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('locks another user account when valid', async () => {
    repo.findUserById.mockResolvedValue({
      id: 'user-2',
      role: UserRole.MEMBER,
      isActive: true,
    } as never);
    repo.updateUserStatus.mockResolvedValue({
      id: 'user-2',
      isActive: false,
    } as never);

    const updated = await service.updateUserActiveStatus('user-2', 'admin-1', {
      isActive: false,
    });

    expect(repo.updateUserStatus).toHaveBeenCalledWith('user-2', false);
    expect(updated.isActive).toBe(false);
  });

  it('requires rejectionReason when rejecting artisan verification', async () => {
    repo.findUserById.mockResolvedValue({
      id: 'user-2',
      role: UserRole.MEMBER,
      artisanProfile: {
        id: 'ap-1',
        verificationStatus: VerificationStatus.PENDING,
      },
    } as never);

    await expect(
      service.moderateUserArtisan('user-2', 'admin-1', {
        verificationStatus: VerificationStatus.REJECTED,
        rejectionReason: '   ',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('approves user as Verified Artisan', async () => {
    repo.findUserById.mockResolvedValue({
      id: 'user-2',
      role: UserRole.MEMBER,
      artisanProfile: {
        id: 'ap-1',
        verificationStatus: VerificationStatus.PENDING,
      },
    } as never);
    repo.moderateArtisanApplication.mockResolvedValue({
      id: 'user-2',
      role: UserRole.ARTISAN,
      artisanProfile: { verificationStatus: VerificationStatus.APPROVED },
    } as never);

    const result = await service.moderateUserArtisan('user-2', 'admin-1', {
      verificationStatus: VerificationStatus.APPROVED,
    });

    expect(repo.moderateArtisanApplication).toHaveBeenCalledWith(
      'user-2',
      'admin-1',
      { verificationStatus: VerificationStatus.APPROVED },
      UserRole.MEMBER,
      true,
    );
    expect(result.role).toBe(UserRole.ARTISAN);
  });
});
