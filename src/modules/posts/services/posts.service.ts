import { Injectable, NotFoundException } from '@nestjs/common';
import { PostsRepository } from '../repositories/posts.repository';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  findPublished(userId?: string) {
    return this.postsRepository.findPublished(userId);
  }

  async findPublishedById(postId: string, userId?: string) {
    const post = await this.postsRepository.findPublishedById(postId, userId);
    if (!post) {
      throw new NotFoundException('Bài viết không còn khả dụng.');
    }
    return post;
  }
}
