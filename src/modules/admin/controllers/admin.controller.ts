import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole, VerificationStatus } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { AdminService } from '../services/admin.service';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Get moderation queue summary (Admin base endpoint)',
  })
  getDashboardSummary() {
    return this.adminService.getDashboardSummary();
  }

  @Get('artisans')
  @ApiOperation({
    summary: 'List Artisan verification tick requests',
  })
  @ApiQuery({ name: 'status', required: false, enum: VerificationStatus })
  listArtisanVerifications(@Query('status') status?: VerificationStatus) {
    return this.adminService.listArtisanVerifications(status);
  }

  @Patch('artisans/:id/moderate')
  @ApiOperation({
    summary: 'Approve or reject an Artisan verification tick request',
  })
  moderateArtisanVerification(
    @Param('id') id: string,
    @CurrentUser('sub') adminId: string,
    @Body() dto: ModerateArtisanDto,
  ) {
    return this.adminService.moderateArtisanVerification(id, adminId, dto);
  }

  @Get('users')
  @ApiOperation({
    summary: 'List users with artisan tick status and search/filter',
  })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({
    name: 'filter',
    required: false,
    enum: ['ALL', 'VERIFIED', 'PENDING', 'LOCKED'],
  })
  listUsers(
    @Query('search') search?: string,
    @Query('filter') filter?: string,
  ) {
    return this.adminService.listUsers(search, filter);
  }

  @Patch('users/:id/status')
  @ApiOperation({
    summary: 'Lock or unlock a non-admin user account',
  })
  updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateUserStatus(id, dto.isActive);
  }

  @Get('village-media')
  @ApiOperation({
    summary: 'List real craft village images and videos stored in Cloudinary',
  })
  @ApiQuery({ name: 'type', required: false, enum: ['IMAGE', 'VIDEO'] })
  @ApiQuery({ name: 'villageId', required: false })
  listVillageMedia(
    @Query('type') type?: string,
    @Query('villageId') villageId?: string,
  ) {
    const normalizedType =
      type === 'IMAGE' || type === 'VIDEO' ? type : undefined;
    return this.adminService.listVillageMedia(normalizedType, villageId);
  }

  @Patch('village-media/:id/status')
  @ApiOperation({
    summary: 'Publish or hide a craft village image/video',
  })
  updateVillageMediaStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateVillageMediaStatus(id, dto.isActive);
  }
}
