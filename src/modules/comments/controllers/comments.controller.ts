import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { ReportCommentDto } from '../../reports/dto/create-report.dto';
import { ReportsService } from '../../reports/services/reports.service';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { GetCommentsQueryDto } from '../dto/get-comments-query.dto';
import { UpdateCommentDto } from '../dto/update-comment.dto';
import { CommentsService } from '../services/comments.service';

@ApiTags('Comments')
@Controller('comments')
export class CommentsController {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly reportsService: ReportsService,
  ) {}

  @OptionalAuth()
  @Get('post/:postId')
  @ApiOperation({ summary: 'List paginated active comments of a post' })
  findByPostId(
    @Param('postId', ParseUUIDPipe) postId: string,
    @Query() query: GetCommentsQueryDto,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.commentsService.findByPostId(
      postId,
      query.page,
      query.limit,
      user?.sub,
      query.sort,
    );
  }

  @Post()
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new comment under a published post' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateCommentDto) {
    return this.commentsService.createComment(
      dto.postId,
      user.sub,
      dto.content,
      dto.parentId,
    );
  }

  @Patch(':commentId')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({ summary: 'Edit own active comment (sets isEdited=true)' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.commentsService.updateComment(commentId, user.sub, dto.content);
  }

  @Delete(':commentId')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Soft-delete own comment (or any comment as Admin)',
  })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('commentId', ParseUUIDPipe) commentId: string,
  ) {
    return this.commentsService.deleteComment(commentId, user.sub, user.role);
  }

  @OptionalAuth()
  @Get(':commentId/likes')
  @ApiOperation({ summary: 'List users who liked an active comment' })
  getLikes(@Param('commentId', ParseUUIDPipe) commentId: string) {
    return this.commentsService.getCommentLikes(commentId);
  }

  @Post(':commentId/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({ summary: 'Toggle like for an active comment' })
  toggleLike(
    @CurrentUser() user: JwtPayload,
    @Param('commentId', ParseUUIDPipe) commentId: string,
  ) {
    return this.commentsService.toggleCommentLike(commentId, user.sub);
  }

  @Post(':commentId/report')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Report an inappropriate comment written by another user',
  })
  reportComment(
    @CurrentUser() user: JwtPayload,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @Body() dto: ReportCommentDto,
  ) {
    return this.reportsService.reportComment(user.sub, commentId, dto);
  }
}
