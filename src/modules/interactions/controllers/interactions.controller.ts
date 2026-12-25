import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { InteractionsService } from '../services/interactions.service';

@ApiTags('Interactions')
@ApiBearerAuth()
@Controller('interactions')
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

  @Get('saved-villages')
  @ApiOperation({
    summary: 'Get saved villages of current user',
  })
  getUserSavedVillages(@CurrentUser() user: JwtPayload) {
    return this.interactionsService.getUserSavedVillages(user.sub);
  }

  @Post('saved-villages/:villageId/toggle')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Toggle saved state for an active craft village (Save Village)',
  })
  toggleSavedVillage(
    @CurrentUser() user: JwtPayload,
    @Param('villageId') villageId: string,
  ) {
    return this.interactionsService.toggleSavedVillage(user.sub, villageId);
  }
}
