import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CraftVillagesService } from '../services/craft-villages.service';

@ApiTags('Craft Villages')
@Controller('craft-villages')
export class CraftVillagesController {
  constructor(private readonly craftVillagesService: CraftVillagesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active craft villages' })
  findAll() {
    return this.craftVillagesService.findAll();
  }

  @Public()
  @Get(':slugOrId')
  @ApiOperation({
    summary:
      'Get active craft village detail with trip-prep metadata & experiences',
  })
  findOne(@Param('slugOrId') slugOrId: string) {
    return this.craftVillagesService.findOneActive(slugOrId);
  }

  @Public()
  @Post(':id/view')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atomically increment view_count for an active craft village',
  })
  incrementViewCount(@Param('id') id: string) {
    return this.craftVillagesService.incrementViewCount(id);
  }
}
