import { Injectable } from '@nestjs/common';
import { ItinerariesRepository } from '../repositories/itineraries.repository';

@Injectable()
export class ItinerariesService {
  constructor(private readonly itinerariesRepository: ItinerariesRepository) {}

  findMyItineraries(userId: string) {
    return this.itinerariesRepository.findByUser(userId);
  }
}
