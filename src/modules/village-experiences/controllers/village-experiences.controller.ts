import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { VillageExperiencesService } from '../services/village-experiences.service';

@ApiTags('Village Experiences')
@Controller('village-experiences')
export class VillageExperiencesController {
  constructor(
    private readonly villageExperiencesService: VillageExperiencesService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List village experiences (base endpoint)' })
  findAll() {
    return this.villageExperiencesService.findAll();
  }
}
