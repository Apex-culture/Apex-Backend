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

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  findPublished(options?: FindPublishedPostsOptions) {
    return this.postsRepository.findPublished(options);
  }

  findFeed(options?: {
    villageId?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const rawSort = options?.sort?.trim().toLowerCase() || 'latest';
    if (rawSort !== 'latest' && rawSort !== 'popular') {
      throw new BadRequestException(
        'Tham số sort chỉ chấp nhận latest hoặc popular',
      );
    }

    return this.postsRepository.findFeed({
      villageId: options?.villageId,
      sort: rawSort as PostSortMode,
      page: options?.page,
      limit: options?.limit,
    });
  }

  async findPublishedById(postId: string) {
    const post = await this.postsRepository.findPublishedById(postId);

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    return post;
  }
}
