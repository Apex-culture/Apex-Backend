import { Module } from '@nestjs/common';
import { AiTripPlannerController } from './controllers/ai-trip-planner.controller';
import { AiTripPlannerRepository } from './repositories/ai-trip-planner.repository';
import { AiTripPlannerService } from './services/ai-trip-planner.service';

@Module({
  controllers: [AiTripPlannerController],
  providers: [AiTripPlannerService, AiTripPlannerRepository],
  exports: [AiTripPlannerService],
})
export class AiTripPlannerModule {}
