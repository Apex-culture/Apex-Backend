import { PartialType } from '@nestjs/swagger';
import { CreateVillageExperienceDto } from './create-village-experience.dto';

export class UpdateVillageExperienceDto extends PartialType(
  CreateVillageExperienceDto,
) {}
