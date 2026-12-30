import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateItineraryDto } from '../dto/create-itinerary.dto';
import { ItinerariesRepository } from '../repositories/itineraries.repository';

@Injectable()
export class ItinerariesService {
  constructor(private readonly itinerariesRepository: ItinerariesRepository) {}

  findMyItineraries(userId: string) {
    return this.itinerariesRepository.findByUser(userId);
  }

  create(userId: string, dto: CreateItineraryDto) {
    return this.itinerariesRepository.create(userId, dto);
  }

  async findPublicById(id: string) {
    const item = await this.itinerariesRepository.findPublicById(id);
    if (!item) {
      throw new NotFoundException('Không tìm thấy lịch trình được chia sẻ.');
    }
    return item;
  }

  async remove(id: string, userId: string) {
    const existing = await this.itinerariesRepository.findByIdAndUser(
      id,
      userId,
    );
    if (!existing) {
      throw new NotFoundException('Không tìm thấy lịch trình.');
    }
    await this.itinerariesRepository.softDelete(id);
    return { deleted: true, id };
  }
}
