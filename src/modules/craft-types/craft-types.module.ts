import { Module } from '@nestjs/common';
import { CraftTypesController } from './controllers/craft-types.controller';
import { CraftTypesRepository } from './repositories/craft-types.repository';
import { CraftTypesService } from './services/craft-types.service';

@Module({
  controllers: [CraftTypesController],
  providers: [CraftTypesService, CraftTypesRepository],
  exports: [CraftTypesService],
})
export class CraftTypesModule {}
