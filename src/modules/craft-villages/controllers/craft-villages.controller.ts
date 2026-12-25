import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { QueryCraftVillagesDto } from '../dto/query-craft-villages.dto';
import { CraftVillagesService } from '../services/craft-villages.service';

@ApiTags('Craft Villages')
@Controller('craft-villages')
export class CraftVillagesController {
  constructor(private readonly craftVillagesService: CraftVillagesService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List approved craft villages with map coordinates and filters',
  })
  findAll(@Query() query: QueryCraftVillagesDto) {
    return this.craftVillagesService.findAll(query);
  }
}
