import {
  BadRequestException,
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
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { diskStorage } from 'multer';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { CreatePostCommentDto } from '../../comments/dto/create-comment.dto';
import { GetCommentsQueryDto } from '../../comments/dto/get-comments-query.dto';
import { CommentsService } from '../../comments/services/comments.service';
import { SharePostDto } from '../../interactions/dto/share-post.dto';
import { InteractionsService } from '../../interactions/services/interactions.service';
import { CreatePostDto } from '../dto/create-post.dto';
import { UpdatePostDto } from '../dto/update-post.dto';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_VIDEO_SIZE_BYTES,
  PostsService,
  type UploadedMediaFile,
} from '../services/posts.service';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
};

const UPLOADS_DIR = join(process.cwd(), 'uploads');
mkdirSync(UPLOADS_DIR, { recursive: true });

@ApiTags('Posts')
@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly interactionsService: InteractionsService,
    private readonly commentsService: CommentsService,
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

  @Post('media')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Upload an image (JPG/PNG/WEBP, max 10MB) or video (MP4/MOV/WEBM, max 50MB) for a post or evidence',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(UPLOADS_DIR, { recursive: true });
          cb(null, UPLOADS_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = MIME_TO_EXT[file.mimetype] ?? '';
          cb(null, `${randomUUID()}${ext}`);
        },
      }),
      limits: {
        fileSize: MAX_VIDEO_SIZE_BYTES,
      },
      fileFilter: (_req, file, cb) => {
        const allowed =
          ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype) ||
          ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype);
        if (!allowed) {
          cb(
            new BadRequestException(
              'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WEBP hoặc MP4, MOV, WEBM',
            ),
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  uploadMedia(
    @UploadedFile() file: UploadedMediaFile | undefined,
    @Req() req: Request,
  ) {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;
    return this.postsService.processUploadedMedia(file, baseUrl);
  }

  @Post()
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Create a new community post (PUBLISHED or PRIVATE) with media and evidence sources',
  })
  createPost(@CurrentUser('sub') userId: string, @Body() dto: CreatePostDto) {
    return this.postsService.createPost(userId, dto);
  }

  @Patch(':postId')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Update own post (edits on PUBLISHED posts go live immediately with isEdited=true)',
  })
  updatePost(
    @CurrentUser('sub') userId: string,
    @Param('postId') postId: string,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.updatePost(userId, postId, dto);
  }

  @Delete('shares/:shareId')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Remove a post share/repost from current user personal profile',
  })
  deletePostShare(
    @CurrentUser() user: JwtPayload,
    @Param('shareId', ParseUUIDPipe) shareId: string,
  ) {
    return this.interactionsService.deletePostShare(user.sub, shareId);
  }

  @Delete(':postId')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Soft-delete own post',
  })
  deletePost(
    @CurrentUser('sub') userId: string,
    @Param('postId') postId: string,
  ) {
    return this.postsService.deletePost(userId, postId);
  }

  @OptionalAuth()
  @Get(':postId/comments')
  @ApiOperation({
    summary: 'List paginated active comments for a published post',
  })
  findComments(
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

  @Post(':postId/comments')
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new comment on a published post' })
  createComment(
    @CurrentUser() user: JwtPayload,
    @Param('postId', ParseUUIDPipe) postId: string,
    @Body() dto: CreatePostCommentDto,
  ) {
    return this.commentsService.createComment(
      postId,
      user.sub,
      dto.content,
      dto.parentId,
    );
  }

  @Post(':postId/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle like for a published post' })
  toggleLike(
    @CurrentUser() user: JwtPayload,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.interactionsService.togglePostLike(user.sub, postId);
  }

  @Post(':postId/share')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ARTISAN, UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Share (repost) a published post onto the current user personal profile',
  })
  sharePostToProfile(
    @CurrentUser() user: JwtPayload,
    @Param('postId', ParseUUIDPipe) postId: string,
    @Body() dto: SharePostDto,
  ) {
    return this.interactionsService.sharePostToProfile(
      user.sub,
      postId,
      dto?.caption,
    );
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
