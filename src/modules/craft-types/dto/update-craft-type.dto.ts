import { PartialType } from '@nestjs/swagger';
import { CreateCraftTypeDto } from './create-craft-type.dto';

export class UpdateCraftTypeDto extends PartialType(CreateCraftTypeDto) {}
