import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module';
import { InteractionsModule } from '../interactions/interactions.module';
import { PostsController } from './controllers/posts.controller';
import { PostsRepository } from './repositories/posts.repository';
import { PostsService } from './services/posts.service';

@Module({
  imports: [InteractionsModule, CommentsModule],
  controllers: [PostsController],
  providers: [PostsService, PostsRepository],
  exports: [PostsService],
})
export class PostsModule {}
