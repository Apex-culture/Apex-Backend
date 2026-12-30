import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PostStatus, UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RequestArtisanVerificationDto } from '../dto/request-artisan-verification.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UsersService } from '../services/users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user personal profile' })
  getMyProfile(@CurrentUser('sub') userId: string) {
    return this.usersService.getMyProfile(userId);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update current user display name, avatar, and short bio',
  })
  updateMyProfile(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateMyProfile(userId, dto);
  }

  @Post('me/artisan-verification')
  @ApiOperation({
    summary: 'Submit or resubmit Artisan verification tick request',
  })
  requestArtisanVerification(
    @CurrentUser('sub') userId: string,
    @Body() dto: RequestArtisanVerificationDto,
  ) {
    return this.usersService.requestArtisanVerification(userId, dto);
  }

  @Delete('me/artisan-verification')
  @ApiOperation({
    summary: 'Withdraw a PENDING Artisan verification tick request',
  })
  withdrawArtisanVerification(@CurrentUser('sub') userId: string) {
    return this.usersService.withdrawArtisanVerification(userId);
  }

  @Get('me/posts')
  @ApiOperation({
    summary:
      'Get posts authored by current user (optional status filter: PUBLISHED | PRIVATE)',
  })
  @ApiQuery({ name: 'status', required: false, enum: PostStatus })
  getMyPosts(
    @CurrentUser('sub') userId: string,
    @Query('status') status?: string,
  ) {
    let parsedStatus: PostStatus | undefined;
    if (status !== undefined && status.trim() !== '') {
      const upper = status.trim().toUpperCase();
      if (upper !== PostStatus.PUBLISHED && upper !== PostStatus.PRIVATE) {
        throw new BadRequestException(
          'Tham số status chỉ chấp nhận PUBLISHED hoặc PRIVATE',
        );
      }
      parsedStatus = upper as PostStatus;
    }
    return this.usersService.getMyPosts(userId, parsedStatus);
  }

  @Get('me/posts/:postId')
  @ApiOperation({
    summary:
      'Get full detail of a post authored by the current user (for editing)',
  })
  getMyPostById(
    @CurrentUser('sub') userId: string,
    @Param('postId') postId: string,
  ) {
    return this.usersService.getMyPostById(userId, postId);
  }

  @Get('me/saved')
  @ApiOperation({
    summary: 'Get craft villages and posts saved by current user',
  })
  getMySaved(@CurrentUser('sub') userId: string) {
    return this.usersService.getMySaved(userId);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'List users (Admin base endpoint)' })
  findAll() {
    return this.usersService.findAll();
  }
}
