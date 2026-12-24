import { Module } from '@nestjs/common';
import { CraftVillagesController } from './controllers/craft-villages.controller';
import { CraftVillagesRepository } from './repositories/craft-villages.repository';
import { CraftVillagesService } from './services/craft-villages.service';

@Module({
  controllers: [CraftVillagesController],
  providers: [CraftVillagesService, CraftVillagesRepository],
  exports: [CraftVillagesService],
})
export class CraftVillagesModule {}
