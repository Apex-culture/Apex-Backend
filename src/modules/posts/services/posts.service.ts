import { Injectable } from '@nestjs/common';
import { PostsRepository } from '../repositories/posts.repository';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  findPublished() {
    return this.postsRepository.findPublished();
  }
}
