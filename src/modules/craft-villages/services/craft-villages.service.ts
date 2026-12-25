import { Injectable, NotFoundException } from '@nestjs/common';
import { CraftVillagesRepository } from '../repositories/craft-villages.repository';

@Injectable()
export class CraftVillagesService {
  constructor(
    private readonly craftVillagesRepository: CraftVillagesRepository,
  ) {}

  findAll() {
    return this.craftVillagesRepository.findAll();
  }

  async findPublicByIdOrSlug(idOrSlug: string, userId?: string) {
    const village = await this.craftVillagesRepository.findPublicByIdOrSlug(
      idOrSlug,
      userId,
    );
    if (!village) {
      throw new NotFoundException('Làng nghề không còn khả dụng.');
    }
    return village;
  }
}
