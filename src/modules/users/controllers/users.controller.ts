import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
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

  @Get('me/posts')
  @ApiOperation({ summary: 'Get posts authored by current user' })
  getMyPosts(@CurrentUser('sub') userId: string) {
    return this.usersService.getMyPosts(userId);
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
