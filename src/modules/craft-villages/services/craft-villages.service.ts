import { Injectable, NotFoundException } from '@nestjs/common';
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

  findPublicLibraryMedia(mediaType?: 'IMAGE' | 'VIDEO') {
    return this.craftVillagesRepository.findPublicLibraryMedia(mediaType);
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
