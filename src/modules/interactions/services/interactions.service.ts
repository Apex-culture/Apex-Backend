import { Injectable, NotFoundException } from '@nestjs/common';
import { InteractionsRepository } from '../repositories/interactions.repository';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
  ) {}

  getUserSavedVillages(userId: string) {
    return this.interactionsRepository.getUserSavedVillages(userId);
  }

  async toggleSavedVillage(userId: string, villageId: string) {
    const result = await this.interactionsRepository.toggleSavedVillage(
      userId,
      villageId,
    );

    if (!result) {
      throw new NotFoundException('Không tìm thấy làng nghề');
    }

    return result;
  }
}
