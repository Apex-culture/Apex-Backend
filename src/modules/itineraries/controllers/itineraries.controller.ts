import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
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
    summary: 'List saved itineraries of current user (base endpoint)',
  })
  findMyItineraries(@CurrentUser() user: JwtPayload) {
    return this.itinerariesService.findMyItineraries(user.sub);
  }

  @Public()
  @Get('public/:id')
  @ApiOperation({
    summary: 'View a shared itinerary by ID without exposing owner PII',
  })
  findPublicById(@Param('id', ParseUUIDPipe) id: string) {
    return this.itinerariesService.findPublicById(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Save a new itinerary to user profile',
  })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateItineraryDto) {
    return this.itinerariesService.create(user.sub, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a saved itinerary of current user',
  })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.itinerariesService.remove(id, user.sub);
  }
}
