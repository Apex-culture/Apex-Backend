import { Injectable } from '@nestjs/common';
import { InteractionsRepository } from '../repositories/interactions.repository';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
  ) {}

  getUserSavedVillages(userId: string) {
    return this.interactionsRepository.getUserSavedVillages(userId);
  }
}
