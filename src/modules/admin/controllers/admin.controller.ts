import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ModerateArtisanDto } from '../dto/moderate-artisan.dto';
import { QueryAdminUsersDto } from '../dto/query-admin-users.dto';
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

  @Get('users')
  @ApiOperation({
    summary:
      'List users with search, role, status, and artisan verification filters',
  })
  listUsers(@Query() query: QueryAdminUsersDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:userId/status')
  @ApiOperation({
    summary: 'Lock or unlock a user account (prevents self-lock)',
  })
  updateUserActiveStatus(
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser('sub') currentAdminId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateUserActiveStatus(
      userId,
      currentAdminId,
      dto,
    );
  }

  @Patch('users/:userId/artisan-verification')
  @ApiOperation({
    summary: 'Approve or reject a user as Verified Artisan',
  })
  moderateUserArtisan(
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser('sub') currentAdminId: string,
    @Body() dto: ModerateArtisanDto,
  ) {
    return this.adminService.moderateUserArtisan(userId, currentAdminId, dto);
  }
}
