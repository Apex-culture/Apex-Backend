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

  async findPublicByIdOrSlug(slugOrId: string, userId?: string) {
    const village = await this.craftVillagesRepository.findActiveBySlugOrId(
      slugOrId,
      userId,
    );
    if (!village) {
      throw new NotFoundException('Làng nghề không còn khả dụng.');
    }
    return village;
  }

  async findOneActive(slugOrId: string) {
    const village =
      await this.craftVillagesRepository.findActiveBySlugOrId(slugOrId);

    if (!village) {
      throw new NotFoundException('Không tìm thấy làng nghề');
    }

    return village;
  }

  async incrementViewCount(id: string) {
    const updated = await this.craftVillagesRepository.incrementViewCount(id);

    if (!updated) {
      throw new NotFoundException('Không tìm thấy làng nghề');
    }

    return {
      villageId: updated.id,
      viewCount: updated.viewCount,
    };
  }
}
