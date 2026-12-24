import { Injectable } from '@nestjs/common';
import { VillageExperiencesRepository } from '../repositories/village-experiences.repository';

@Injectable()
export class VillageExperiencesService {
  constructor(
    private readonly villageExperiencesRepository: VillageExperiencesRepository,
  ) {}

  findAll() {
    return this.villageExperiencesRepository.findAll();
  }
}
