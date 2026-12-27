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
