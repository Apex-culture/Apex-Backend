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
}
