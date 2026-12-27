import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FindPublishedPostsOptions,
  PostSortMode,
  PostsRepository,
} from '../repositories/posts.repository';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_IMAGES_PER_POST = 10;
export const MAX_VIDEOS_PER_POST = 1;
export const MAX_EVIDENCES_PER_POST = 5;

const SAFE_UPLOAD_PATH_REGEX = /^\/uploads\/[a-zA-Z0-9._-]+$/;

export interface UploadedMediaFile {
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  originalname?: string;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeMediaUrl(raw: string): boolean {
  if (raw.includes('..')) {
    return false;
  }
  return SAFE_UPLOAD_PATH_REGEX.test(raw) || isSafeHttpUrl(raw);
}

function safeUnlink(filePath?: string) {
  if (!filePath) return;
  try {
    unlinkSync(filePath);
  } catch {
    // Ignore cleanup errors if file was already removed.
  }
}

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  findPublished(options: FindPublishedPostsOptions | string = {}) {
    return this.postsRepository.findPublished(options);
  }

  findFeed(
    options: Omit<FindPublishedPostsOptions, 'sort'> & { sort?: string } = {},
  ) {
    const rawSort = options.sort?.trim().toLowerCase() || 'latest';
    if (rawSort !== 'latest' && rawSort !== 'popular') {
      throw new BadRequestException(
        'Tham số sort chỉ chấp nhận latest hoặc popular',
      );
    }

    return this.postsRepository.findFeed({
      villageId: options.villageId,
      sort: rawSort as PostSortMode,
      page: options.page,
      limit: options.limit,
      userId: options.userId,
    });
  }

  async findPublishedById(postId: string, userId?: string) {
    const post = await this.postsRepository.findPublishedById(postId, userId);

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    return post;
  }
}
