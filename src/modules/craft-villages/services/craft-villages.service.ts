import { Injectable } from '@nestjs/common';
import { QueryCraftVillagesDto } from '../dto/query-craft-villages.dto';
import { CraftVillagesRepository } from '../repositories/craft-villages.repository';

@Injectable()
export class CraftVillagesService {
  constructor(
    private readonly craftVillagesRepository: CraftVillagesRepository,
  ) {}

  async findAll(query?: QueryCraftVillagesDto) {
    const villages = await this.craftVillagesRepository.findAll(query);
    return villages.map((v) => ({
      ...v,
      latitude: v.latitude !== null ? Number(v.latitude) : null,
      longitude: v.longitude !== null ? Number(v.longitude) : null,
      estimatedCost: v.estimatedCost !== null ? Number(v.estimatedCost) : null,
    }));
  }
}
