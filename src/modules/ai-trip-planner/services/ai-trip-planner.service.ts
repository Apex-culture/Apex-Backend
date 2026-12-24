import { Injectable } from '@nestjs/common';
import { AiTripPlannerRepository } from '../repositories/ai-trip-planner.repository';

@Injectable()
export class AiTripPlannerService {
  constructor(
    private readonly aiTripPlannerRepository: AiTripPlannerRepository,
  ) {}

  findMySessions(userId: string) {
    return this.aiTripPlannerRepository.findSessionsByUser(userId);
  }
}
