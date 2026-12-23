import { Module } from '@nestjs/common';
import { InteractionsController } from './controllers/interactions.controller';
import { InteractionsRepository } from './repositories/interactions.repository';
import { InteractionsService } from './services/interactions.service';

@Module({
  controllers: [InteractionsController],
  providers: [InteractionsService, InteractionsRepository],
  exports: [InteractionsService],
})
export class InteractionsModule {}
