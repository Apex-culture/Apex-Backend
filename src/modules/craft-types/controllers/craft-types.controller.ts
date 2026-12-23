import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CraftTypesService } from '../services/craft-types.service';

@ApiTags('Craft Types')
@Controller('craft-types')
export class CraftTypesController {
  constructor(private readonly craftTypesService: CraftTypesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all craft types' })
  findAll() {
    return this.craftTypesService.findAll();
  }
}
