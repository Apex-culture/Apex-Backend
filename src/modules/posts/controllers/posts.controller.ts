import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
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
  @ApiOperation({ summary: 'List published community posts (base endpoint)' })
  findPublished(@CurrentUser() user?: JwtPayload) {
    return this.postsService.findPublished(user?.sub);
  }

  @OptionalAuth()
  @Get(':postId')
  @ApiOperation({ summary: 'Get one published community post' })
  findPublishedById(
    @CurrentUser() user: JwtPayload | undefined,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.postsService.findPublishedById(postId, user?.sub);
  }

  @Post(':postId/like')
  @ApiOperation({ summary: 'Toggle like for a published post' })
  toggleLike(
    @CurrentUser() user: JwtPayload,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.interactionsService.togglePostLike(user.sub, postId);
  }
}
