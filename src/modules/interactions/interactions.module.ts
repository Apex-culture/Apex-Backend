import { Module } from '@nestjs/common';
import { BookmarksController } from './controllers/bookmarks.controller';
import { InteractionsController } from './controllers/interactions.controller';
import { InteractionsRepository } from './repositories/interactions.repository';
import { InteractionsService } from './services/interactions.service';

@Module({
  controllers: [InteractionsController, BookmarksController],
  providers: [InteractionsService, InteractionsRepository],
  exports: [InteractionsService],
})
export class InteractionsModule {}
