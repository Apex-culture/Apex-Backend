import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { PostsService } from '../services/posts.service';

@ApiTags('Posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'List published community posts (supports optional village_id filter)',
  })
  @ApiQuery({ name: 'village_id', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findPublished(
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
    });
  }

  @Public()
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
    });
  }

  @Public()
  @Get(':postId')
  @ApiOperation({
    summary: 'Get full detail of a published community post',
  })
  findOne(@Param('postId') postId: string) {
    return this.postsService.findPublishedById(postId);
  }
}
