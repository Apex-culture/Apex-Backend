import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CommentsService } from '../services/comments.service';

@ApiTags('Comments')
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Public()
  @Get('post/:postId')
  @ApiOperation({ summary: 'List comments of a post (base endpoint)' })
  findByPostId(@Param('postId', ParseUUIDPipe) postId: string) {
    return this.commentsService.findByPostId(postId);
  }
}
