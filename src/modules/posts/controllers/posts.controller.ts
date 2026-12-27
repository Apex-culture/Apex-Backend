import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { InteractionsService } from '../../interactions/services/interactions.service';
import { PostsService } from '../services/posts.service';

@ApiTags('Posts')
@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly interactionsService: InteractionsService,
  ) {}

  @OptionalAuth()
  @Get()
  @ApiOperation({
    summary:
      'List published community posts (supports optional village_id filter)',
  })
  @ApiQuery({ name: 'village_id', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findPublished(
    @CurrentUser() user?: JwtPayload,
    @Query('village_id') villageId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = page ? Number(page) : undefined;
    const parsedLimit = limit ? Number(limit) : undefined;

    return this.postsService.findPublished({
      villageId: villageId?.trim() || undefined,
      page: Number.isFinite(parsedPage) ? parsedPage : undefined,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      userId: user?.sub,
    });
  }

  @OptionalAuth()
  @Get('feed')
  @ApiOperation({
    summary:
      'Paginated social feed of published posts (supports sort=latest|popular)',
  })
  @ApiQuery({ name: 'sort', required: false, enum: ['latest', 'popular'] })
  @ApiQuery({ name: 'village_id', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findFeed(
    @CurrentUser() user?: JwtPayload,
    @Query('sort') sort?: string,
    @Query('village_id') villageId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = page ? Number(page) : undefined;
    const parsedLimit = limit ? Number(limit) : undefined;

    return this.postsService.findFeed({
      sort,
      villageId: villageId?.trim() || undefined,
      page: Number.isFinite(parsedPage) ? parsedPage : undefined,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      userId: user?.sub,
    });
  }

  @Post(':postId/like')
  @ApiOperation({ summary: 'Toggle like for a published post' })
  toggleLike(
    @CurrentUser() user: JwtPayload,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.interactionsService.togglePostLike(user.sub, postId);
  }

  @OptionalAuth()
  @Get(':postId')
  @ApiOperation({
    summary: 'Get full detail of a published community post',
  })
  findOne(
    @CurrentUser() user: JwtPayload | undefined,
    @Param('postId') postId: string,
  ) {
    return this.postsService.findPublishedById(postId, user?.sub);
  }
}
