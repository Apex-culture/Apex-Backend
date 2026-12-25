import { Injectable } from '@nestjs/common';
import {
  FindPublishedPostsOptions,
  PostsRepository,
} from '../repositories/posts.repository';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  findPublished(options?: FindPublishedPostsOptions) {
    return this.postsRepository.findPublished(options);
  }
}
