import { Injectable } from '@nestjs/common';
import { CraftVillagesRepository } from '../repositories/craft-villages.repository';

@Injectable()
export class CraftVillagesService {
  constructor(
    private readonly craftVillagesRepository: CraftVillagesRepository,
  ) {}

  findAll() {
    return this.craftVillagesRepository.findAll();
  }
}
