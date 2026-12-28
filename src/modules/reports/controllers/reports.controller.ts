import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { CreateReportDto } from '../dto/create-report.dto';
import { ReportsService } from '../services/reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('me')
  @ApiOperation({
    summary: 'List reports submitted by current user',
  })
  findMyReports(@CurrentUser() user: JwtPayload) {
    return this.reportsService.findMyReports(user.sub);
  }

  @Post()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Submit a violation report for a comment or post',
  })
  createReport(@CurrentUser() user: JwtPayload, @Body() dto: CreateReportDto) {
    return this.reportsService.createReport(user.sub, dto);
  }
}
