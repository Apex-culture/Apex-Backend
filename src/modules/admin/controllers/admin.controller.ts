import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
import {
  CreateAdminVillageDto,
  UpdateAdminVillageDto,
} from '../dto/admin-village.dto';
import {
  CreateAdminVillageMediaDto,
  UpdateAdminVillageMediaDto,
} from '../dto/admin-village-media.dto';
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
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  listUsers(
    @Query('search') search?: string,
    @Query('filter') filter?: string,
    @Query('role') role?: UserRole,
  ) {
    return this.adminService.listUsers(search, filter, role);
  }

  @Patch('users/:id/status')
  @ApiOperation({
    summary: 'Lock or unlock a non-admin user account (prevents self-lock)',
  })
  updateUserStatus(
    @Param('id') id: string,
    @CurrentUser('sub') currentAdminId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateUserStatus(id, dto.isActive, currentAdminId);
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

  @Get('craft-types')
  @ApiOperation({ summary: 'List craft types for Admin village CRUD' })
  listCraftTypes() {
    return this.adminService.listCraftTypes();
  }

  @Post('villages')
  @ApiOperation({ summary: 'Create a craft village (Admin)' })
  createVillage(@Body() dto: CreateAdminVillageDto) {
    return this.adminService.createVillage(dto);
  }

  @Patch('villages/:id')
  @ApiOperation({ summary: 'Update a craft village (Admin)' })
  updateVillage(@Param('id') id: string, @Body() dto: UpdateAdminVillageDto) {
    return this.adminService.updateVillage(id, dto);
  }

  @Delete('villages/:id')
  @ApiOperation({ summary: 'Soft-delete a craft village (Admin)' })
  deleteVillage(@Param('id') id: string) {
    return this.adminService.deleteVillage(id);
  }

  @Post('village-media')
  @ApiOperation({ summary: 'Create a craft village image or video (Admin)' })
  createVillageMedia(@Body() dto: CreateAdminVillageMediaDto) {
    return this.adminService.createVillageMedia(dto);
  }

  @Patch('village-media/:id')
  @ApiOperation({ summary: 'Update a craft village image or video (Admin)' })
  updateVillageMedia(
    @Param('id') id: string,
    @Body() dto: UpdateAdminVillageMediaDto,
  ) {
    return this.adminService.updateVillageMedia(id, dto);
  }

  @Delete('village-media/:id')
  @ApiOperation({ summary: 'Delete a craft village image or video (Admin)' })
  deleteVillageMedia(@Param('id') id: string) {
    return this.adminService.deleteVillageMedia(id);
  }
}
