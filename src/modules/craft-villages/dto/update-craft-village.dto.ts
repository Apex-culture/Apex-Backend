import { PartialType } from '@nestjs/swagger';
import { CreateCraftVillageDto } from './create-craft-village.dto';

export class UpdateCraftVillageDto extends PartialType(CreateCraftVillageDto) {}
