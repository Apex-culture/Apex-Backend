import { Module } from '@nestjs/common';
import { VillageExperiencesController } from './controllers/village-experiences.controller';
import { VillageExperiencesRepository } from './repositories/village-experiences.repository';
import { VillageExperiencesService } from './services/village-experiences.service';

@Module({
  controllers: [VillageExperiencesController],
  providers: [VillageExperiencesService, VillageExperiencesRepository],
  exports: [VillageExperiencesService],
})
export class VillageExperiencesModule {}
