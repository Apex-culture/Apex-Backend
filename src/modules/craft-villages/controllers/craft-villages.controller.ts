import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { QueryCraftVillagesDto } from '../dto/query-craft-villages.dto';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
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

  @Public()
  @Get('media/library')
  @ApiOperation({
    summary: 'List active craft village images and videos for Mobile Library',
  })
  findLibraryMedia(@Query('type') type?: string) {
    const mediaType =
      type === 'IMAGE' || type === 'VIDEO' ? type : undefined;
    return this.craftVillagesService.findPublicLibraryMedia(mediaType);
  }

  @OptionalAuth()
  @Get(':slugOrId')
  @ApiOperation({
    summary:
      'Get active craft village detail with trip-prep metadata, experiences, and bookmark state',
  })
  findOne(
    @Param('slugOrId') slugOrId: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.craftVillagesService.findPublicByIdOrSlug(slugOrId, user?.sub);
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
