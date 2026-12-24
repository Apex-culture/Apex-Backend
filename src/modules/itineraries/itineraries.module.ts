import { Module } from '@nestjs/common';
import { ItinerariesController } from './controllers/itineraries.controller';
import { ItinerariesRepository } from './repositories/itineraries.repository';
import { ItinerariesService } from './services/itineraries.service';

@Module({
  controllers: [ItinerariesController],
  providers: [ItinerariesService, ItinerariesRepository],
  exports: [ItinerariesService],
})
export class ItinerariesModule {}
