import {
  BadRequestException,
  Controller,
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
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { mkdirSync, unlinkSync } from 'fs';
import { diskStorage } from 'multer';
import { join } from 'path';
import { Roles } from '../../common/decorators/roles.decorator';
import { CloudinaryService, type UploadFolder } from './cloudinary.service';

const UPLOADS_DIR = join(process.cwd(), 'uploads');
mkdirSync(UPLOADS_DIR, { recursive: true });

const MAX_IMAGE_OR_DOC_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);
const ALLOWED_DOC_MIME = new Set(['application/pdf']);

const ALLOWED_FOLDERS = new Set<UploadFolder>([
  'posts',
  'avatars',
  'artisan-proofs',
  'villages',
  'general',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'application/pdf': '.pdf',
};

interface MulterFile {
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  originalname?: string;
}

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post()
  @ApiBearerAuth()
  @Roles(UserRole.MEMBER, UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Upload image/PDF (max 10MB) or video (max 50MB) to Cloudinary (local fallback when keys unset)',
  })
  @ApiQuery({
    name: 'folder',
    required: false,
    enum: ['posts', 'avatars', 'artisan-proofs', 'villages', 'general'],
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
        fileSize: MAX_VIDEO_BYTES,
      },
      fileFilter: (_req, file, cb) => {
        const allowed =
          ALLOWED_IMAGE_MIME.has(file.mimetype) ||
          ALLOWED_VIDEO_MIME.has(file.mimetype) ||
          ALLOWED_DOC_MIME.has(file.mimetype);
        if (!allowed) {
          cb(
            new BadRequestException(
              'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WEBP, PDF hoặc MP4, MOV, WEBM',
            ),
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  async uploadFile(
    @UploadedFile() file: MulterFile | undefined,
    @Query('folder') rawFolder: string | undefined,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp để tải lên');
    }

    const isImage = ALLOWED_IMAGE_MIME.has(file.mimetype);
    const isVideo = ALLOWED_VIDEO_MIME.has(file.mimetype);
    const isDoc = ALLOWED_DOC_MIME.has(file.mimetype);

    if ((isImage || isDoc) && file.size > MAX_IMAGE_OR_DOC_BYTES) {
      try {
        unlinkSync(file.path);
      } catch {
        // ignore
      }
      throw new BadRequestException('Ảnh hoặc PDF tải lên tối đa 10 MB');
    }

    const folder: UploadFolder =
      rawFolder && ALLOWED_FOLDERS.has(rawFolder as UploadFolder)
        ? (rawFolder as UploadFolder)
        : 'general';

    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    return this.cloudinaryService.uploadFile({
      filePath: file.path,
      filename: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      originalName: file.originalname,
      baseUrl,
      folder,
      mediaType: isVideo ? 'VIDEO' : isDoc ? 'DOCUMENT' : 'IMAGE',
    });
  }
}
