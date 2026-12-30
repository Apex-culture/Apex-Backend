import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { MediaType, PostStatus } from '@prisma/client';
import { unlinkSync } from 'node:fs';
import { CloudinaryService } from '../../uploads/cloudinary.service';
import { CreatePostDto } from '../dto/create-post.dto';
import { UpdatePostDto } from '../dto/update-post.dto';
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
  constructor(
    private readonly postsRepository: PostsRepository,
    @Optional() private readonly cloudinaryService?: CloudinaryService,
  ) {}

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

  async processUploadedMedia(
    file: UploadedMediaFile | undefined,
    baseUrl: string,
  ) {
    if (!file) {
      throw new BadRequestException(
        'Vui lòng chọn tệp ảnh hoặc video để tải lên',
      );
    }

    const isImage = ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype);
    const isVideo = ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype);

    if (!isImage && !isVideo) {
      safeUnlink(file.path);
      throw new BadRequestException(
        'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WEBP hoặc MP4, MOV, WEBM',
      );
    }

    if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
      safeUnlink(file.path);
      throw new BadRequestException('Ảnh tải lên tối đa 10 MB');
    }

    if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
      safeUnlink(file.path);
      throw new BadRequestException('Video tải lên tối đa 50 MB');
    }

    const mediaType = isImage ? MediaType.IMAGE : MediaType.VIDEO;

    if (this.cloudinaryService) {
      const stored = await this.cloudinaryService.uploadFile({
        filePath: file.path,
        filename: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        originalName: file.originalname,
        baseUrl,
        folder: 'posts',
        mediaType,
      });
      return {
        url: stored.url,
        relativeUrl: stored.relativeUrl,
        publicId: stored.publicId,
        provider: stored.provider,
        mediaType,
        mimeType: stored.mimeType,
        size: stored.size,
      };
    }

    const relativeUrl = `/uploads/${file.filename}`;
    return {
      url: `${baseUrl}${relativeUrl}`,
      relativeUrl,
      publicId: null,
      provider: 'local' as const,
      mediaType,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async createPost(authorId: string, dto: CreatePostDto) {
    const author = await this.postsRepository.findAuthorForCreate(authorId);
    if (!author || !author.isActive) {
      throw new ForbiddenException(
        'Tài khoản của bạn hiện không thể đăng bài viết',
      );
    }

    const status = dto.status ?? PostStatus.PUBLISHED;
    const isPublish = status === PostStatus.PUBLISHED;

    const title = dto.title?.trim() ?? '';
    const content = dto.content?.trim() ?? '';
    const villageId = dto.villageId?.trim() || null;
    const proposedVillageName = dto.proposedVillageName?.trim() || null;
    const proposedVillageProvince = dto.proposedVillageProvince?.trim() || null;
    const proposedVillageRegion = dto.proposedVillageRegion ?? null;

    if (title.length < (isPublish ? 5 : 1)) {
      throw new BadRequestException(
        isPublish
          ? 'Tiêu đề bài viết phải từ 5 đến 200 ký tự'
          : 'Tiêu đề không được để trống',
      );
    }

    if (isPublish && content.length < 20) {
      throw new BadRequestException(
        'Nội dung bài viết khi đăng phải có ít nhất 20 ký tự',
      );
    }

    if (villageId && proposedVillageName) {
      throw new BadRequestException(
        'Chỉ chọn làng nghề có sẵn hoặc đề xuất làng nghề mới, không chọn cả hai',
      );
    }

    if (proposedVillageName && !proposedVillageRegion) {
      throw new BadRequestException(
        'Vui lòng chọn vùng miền cho làng nghề đề xuất',
      );
    }

    if (isPublish && !villageId && !proposedVillageName) {
      throw new BadRequestException(
        'Vui lòng chọn làng nghề liên quan hoặc đề xuất làng nghề mới',
      );
    }

    if (villageId) {
      const village =
        await this.postsRepository.findActiveVillageById(villageId);
      if (!village) {
        throw new NotFoundException(
          'Làng nghề đã chọn không tồn tại hoặc không còn hoạt động',
        );
      }
    }

    const rawMedia = dto.media ?? [];
    let imageCount = 0;
    let videoCount = 0;
    const media = rawMedia.map((item, index) => {
      const url = item.url.trim();
      if (!isSafeMediaUrl(url)) {
        throw new BadRequestException(
          'Đường dẫn ảnh/video không hợp lệ. Chỉ chấp nhận http(s):// hoặc tệp đã tải lên',
        );
      }
      if (item.mediaType === MediaType.IMAGE) imageCount += 1;
      if (item.mediaType === MediaType.VIDEO) videoCount += 1;
      return {
        mediaType: item.mediaType,
        url,
        caption: item.caption?.trim() || null,
        sortOrder: item.sortOrder ?? index,
      };
    });

    if (imageCount > MAX_IMAGES_PER_POST) {
      throw new BadRequestException(
        `Mỗi bài viết tối đa ${MAX_IMAGES_PER_POST} ảnh`,
      );
    }

    if (videoCount > MAX_VIDEOS_PER_POST) {
      throw new BadRequestException(
        `Mỗi bài viết tối đa ${MAX_VIDEOS_PER_POST} video`,
      );
    }

    const rawEvidences = dto.evidences ?? [];
    if (rawEvidences.length > MAX_EVIDENCES_PER_POST) {
      throw new BadRequestException(
        `Mỗi bài viết tối đa ${MAX_EVIDENCES_PER_POST} nguồn minh chứng`,
      );
    }

    const evidences = rawEvidences.map((item) => {
      const evidenceTitle = item.title.trim();
      if (evidenceTitle.length < 2) {
        throw new BadRequestException(
          'Tên nguồn tham khảo/minh chứng phải có ít nhất 2 ký tự',
        );
      }

      const sourceUrl = item.sourceUrl?.trim() || null;
      if (sourceUrl && !isSafeHttpUrl(sourceUrl)) {
        throw new BadRequestException(
          'Link tài liệu tham khảo phải bắt đầu bằng http:// hoặc https://',
        );
      }

      const imageUrl = item.imageUrl?.trim() || null;
      if (imageUrl && !isSafeMediaUrl(imageUrl)) {
        throw new BadRequestException(
          'Đường dẫn ảnh minh chứng không hợp lệ',
        );
      }

      return {
        title: evidenceTitle,
        sourceUrl,
        imageUrl,
        artisanInterviewed: item.artisanInterviewed?.trim() || null,
        description: item.description?.trim() || null,
      };
    });

    return this.postsRepository.createPostWithRelations({
      authorId,
      status,
      title,
      content,
      villageId,
      proposedVillageName,
      proposedVillageProvince: proposedVillageName
        ? proposedVillageProvince
        : null,
      proposedVillageRegion: proposedVillageName ? proposedVillageRegion : null,
      publishedAt: isPublish ? new Date() : null,
      media,
      evidences,
    });
  }

  async updatePost(userId: string, postId: string, dto: UpdatePostDto) {
    const existing = await this.postsRepository.findOwnedPostById(postId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    if (existing.authorId !== userId) {
      throw new ForbiddenException(
        'Bạn không có quyền chỉnh sửa bài viết của người khác',
      );
    }

    if (
      existing.status === PostStatus.PRIVATE &&
      existing.rejectionOrHideReason
    ) {
      throw new ForbiddenException(
        'Không thể chỉnh sửa bài viết đã bị gỡ do vi phạm',
      );
    }

    const nextStatus = dto.status ?? existing.status;
    const isNextPublished = nextStatus === PostStatus.PUBLISHED;
    const wasPublished = existing.status === PostStatus.PUBLISHED;

    const nextTitle =
      dto.title !== undefined ? dto.title.trim() : existing.title;
    const nextContent =
      dto.content !== undefined ? dto.content.trim() : existing.content;

    if (nextTitle.length < (isNextPublished ? 5 : 1)) {
      throw new BadRequestException(
        isNextPublished
          ? 'Tiêu đề bài viết phải từ 5 đến 200 ký tự'
          : 'Tiêu đề không được để trống',
      );
    }

    if (isNextPublished && nextContent.length < 20) {
      throw new BadRequestException(
        'Nội dung bài viết khi đăng phải có ít nhất 20 ký tự',
      );
    }

    const updatingVillage =
      dto.villageId !== undefined ||
      dto.proposedVillageName !== undefined ||
      dto.proposedVillageRegion !== undefined ||
      dto.proposedVillageProvince !== undefined;

    let nextVillageId = existing.villageId;
    let nextProposedName = existing.proposedVillageName;
    let nextProposedProvince = existing.proposedVillageProvince;
    let nextProposedRegion = existing.proposedVillageRegion;

    if (updatingVillage) {
      const requestedVillageId =
        dto.villageId !== undefined ? dto.villageId?.trim() || null : null;
      const requestedProposedName =
        dto.proposedVillageName !== undefined
          ? dto.proposedVillageName?.trim() || null
          : null;
      const requestedProposedProvince =
        dto.proposedVillageProvince !== undefined
          ? dto.proposedVillageProvince?.trim() || null
          : null;
      const requestedProposedRegion = dto.proposedVillageRegion ?? null;

      if (requestedVillageId && requestedProposedName) {
        throw new BadRequestException(
          'Chỉ chọn làng nghề có sẵn hoặc đề xuất làng nghề mới, không chọn cả hai',
        );
      }

      if (requestedProposedName && !requestedProposedRegion) {
        throw new BadRequestException(
          'Vui lòng chọn vùng miền cho làng nghề đề xuất',
        );
      }

      if (requestedVillageId) {
        const village =
          await this.postsRepository.findActiveVillageById(requestedVillageId);
        if (!village) {
          throw new NotFoundException(
            'Làng nghề đã chọn không tồn tại hoặc không còn hoạt động',
          );
        }
        nextVillageId = requestedVillageId;
        nextProposedName = null;
        nextProposedProvince = null;
        nextProposedRegion = null;
      } else if (requestedProposedName) {
        nextVillageId = null;
        nextProposedName = requestedProposedName;
        nextProposedProvince = requestedProposedProvince;
        nextProposedRegion = requestedProposedRegion;
      }
    }

    if (isNextPublished && !nextVillageId && !nextProposedName) {
      throw new BadRequestException(
        'Vui lòng chọn làng nghề liên quan hoặc đề xuất làng nghề mới',
      );
    }

    let media:
      | Array<{
          mediaType: MediaType;
          url: string;
          caption: string | null;
          sortOrder: number;
        }>
      | undefined;

    if (dto.media !== undefined) {
      let imageCount = 0;
      let videoCount = 0;
      media = dto.media.map((item, index) => {
        const url = item.url.trim();
        if (!isSafeMediaUrl(url)) {
          throw new BadRequestException(
            'Đường dẫn ảnh/video không hợp lệ. Chỉ chấp nhận http(s):// hoặc tệp đã tải lên',
          );
        }
        if (item.mediaType === MediaType.IMAGE) imageCount += 1;
        if (item.mediaType === MediaType.VIDEO) videoCount += 1;
        return {
          mediaType: item.mediaType,
          url,
          caption: item.caption?.trim() || null,
          sortOrder: item.sortOrder ?? index,
        };
      });

      if (imageCount > MAX_IMAGES_PER_POST) {
        throw new BadRequestException(
          `Mỗi bài viết tối đa ${MAX_IMAGES_PER_POST} ảnh`,
        );
      }
      if (videoCount > MAX_VIDEOS_PER_POST) {
        throw new BadRequestException(
          `Mỗi bài viết tối đa ${MAX_VIDEOS_PER_POST} video`,
        );
      }
    }

    let evidences:
      | Array<{
          title: string;
          sourceUrl: string | null;
          imageUrl: string | null;
          artisanInterviewed: string | null;
          description: string | null;
        }>
      | undefined;

    if (dto.evidences !== undefined) {
      if (dto.evidences.length > MAX_EVIDENCES_PER_POST) {
        throw new BadRequestException(
          `Mỗi bài viết tối đa ${MAX_EVIDENCES_PER_POST} nguồn minh chứng`,
        );
      }
      evidences = dto.evidences.map((item) => {
        const evidenceTitle = item.title.trim();
        if (evidenceTitle.length < 2) {
          throw new BadRequestException(
            'Tên nguồn tham khảo/minh chứng phải có ít nhất 2 ký tự',
          );
        }
        const sourceUrl = item.sourceUrl?.trim() || null;
        if (sourceUrl && !isSafeHttpUrl(sourceUrl)) {
          throw new BadRequestException(
            'Link tài liệu tham khảo phải bắt đầu bằng http:// hoặc https://',
          );
        }
        const imageUrl = item.imageUrl?.trim() || null;
        if (imageUrl && !isSafeMediaUrl(imageUrl)) {
          throw new BadRequestException(
            'Đường dẫn ảnh minh chứng không hợp lệ',
          );
        }
        return {
          title: evidenceTitle,
          sourceUrl,
          imageUrl,
          artisanInterviewed: item.artisanInterviewed?.trim() || null,
          description: item.description?.trim() || null,
        };
      });
    }

    const contentChanged =
      dto.title !== undefined ||
      dto.content !== undefined ||
      dto.media !== undefined ||
      dto.evidences !== undefined ||
      updatingVillage;

    const markEdited = (wasPublished && contentChanged) || existing.isEdited;

    return this.postsRepository.updatePostWithRelations({
      postId,
      title: nextTitle,
      content: nextContent,
      status: nextStatus,
      villageId: nextVillageId,
      proposedVillageName: nextProposedName,
      proposedVillageProvince: nextProposedProvince,
      proposedVillageRegion: nextProposedRegion,
      isEdited: markEdited,
      editedAt: wasPublished && contentChanged ? new Date() : existing.editedAt,
      publishedAt:
        isNextPublished && !existing.publishedAt
          ? new Date()
          : existing.publishedAt,
      media,
      evidences,
    });
  }

  async deletePost(userId: string, postId: string) {
    const existing = await this.postsRepository.findOwnedPostById(postId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    if (existing.authorId !== userId) {
      throw new ForbiddenException(
        'Bạn không có quyền xóa bài viết của người khác',
      );
    }

    await this.postsRepository.softDeletePost(postId);
    return {
      deleted: true,
      postId,
    };
  }
}
