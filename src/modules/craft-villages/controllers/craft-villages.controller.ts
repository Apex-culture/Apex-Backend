import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { CraftVillagesService } from '../services/craft-villages.service';

@ApiTags('Craft Villages')
@Controller('craft-villages')
export class CraftVillagesController {
  constructor(private readonly craftVillagesService: CraftVillagesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List craft villages (base endpoint)' })
  findAll() {
    return this.craftVillagesService.findAll();
  }

  @OptionalAuth()
  @Get(':idOrSlug')
  @ApiOperation({
    summary: 'Get an active craft village and its current-user bookmark state',
  })
  findPublicByIdOrSlug(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.craftVillagesService.findPublicByIdOrSlug(idOrSlug, user?.sub);
  }
}
