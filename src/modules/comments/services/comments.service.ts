import { Injectable } from '@nestjs/common';
import { CommentsRepository } from '../repositories/comments.repository';

@Injectable()
export class CommentsService {
  constructor(private readonly commentsRepository: CommentsRepository) {}

  findByPostId(postId: string) {
    return this.commentsRepository.findByPostId(postId);
  }
}
