import { Injectable } from '@nestjs/common';
import { CraftTypesRepository } from '../repositories/craft-types.repository';

@Injectable()
export class CraftTypesService {
  constructor(private readonly craftTypesRepository: CraftTypesRepository) {}

  findAll() {
    return this.craftTypesRepository.findAll();
  }
}
