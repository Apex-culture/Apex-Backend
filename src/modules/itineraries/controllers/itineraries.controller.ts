import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { ItinerariesService } from '../services/itineraries.service';

@ApiTags('Itineraries')
@ApiBearerAuth()
@Controller('itineraries')
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Get('me')
  @ApiOperation({
    summary: 'List saved itineraries of current user (base endpoint)',
  })
  findMyItineraries(@CurrentUser() user: JwtPayload) {
    return this.itinerariesService.findMyItineraries(user.sub);
  }
}
