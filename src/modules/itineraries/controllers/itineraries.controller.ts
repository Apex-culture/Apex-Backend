import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { CreateItineraryDto } from '../dto/create-itinerary.dto';
import { ItinerariesService } from '../services/itineraries.service';

@ApiTags('Itineraries')
@ApiBearerAuth()
@Controller('itineraries')
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Get('me')
  @ApiOperation({
    summary: 'List saved itineraries of current user (AV-22)',
  })
  findMyItineraries(@CurrentUser() user: JwtPayload) {
    return this.itinerariesService.findMyItineraries(user.sub);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get detail of a saved itinerary owned by current user (AV-22)',
  })
  findOneOwned(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.itinerariesService.findOneOwned(user.sub, id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Save an AI-generated itinerary to My Itineraries (AV-22)',
  })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateItineraryDto) {
    return this.itinerariesService.create(user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Soft-delete a saved itinerary owned by current user (AV-22)',
  })
  removeOwned(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.itinerariesService.removeOwned(user.sub, id);
  }
}
