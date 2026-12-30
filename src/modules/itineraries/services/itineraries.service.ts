import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateItineraryDto } from '../dto/create-itinerary.dto';
import { ItinerariesRepository } from '../repositories/itineraries.repository';

@Injectable()
export class ItinerariesService {
  constructor(private readonly itinerariesRepository: ItinerariesRepository) {}

  findMyItineraries(userId: string) {
    return this.itinerariesRepository.findByUser(userId);
  }

  async findOneOwned(userId: string, id: string) {
    const item = await this.itinerariesRepository.findOwnedById(userId, id);
    if (!item) {
      throw new NotFoundException('Không tìm thấy lịch trình');
    }
    return item;
  }

  create(userId: string, dto: CreateItineraryDto) {
    return this.itinerariesRepository.createForUser(userId, dto);
  }

  async removeOwned(userId: string, id: string) {
    const deleted = await this.itinerariesRepository.softDeleteForUser(
      userId,
      id,
    );
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy lịch trình');
    }
    return {
      id: deleted.id,
      deleted: true,
    };
  }
}
