import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../../common/decorators/optional-auth.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { NearbyPlacesDto } from '../dto/nearby-places.dto';
import { SendChatMessageDto } from '../dto/send-chat-message.dto';
import { AiTripPlannerService } from '../services/ai-trip-planner.service';

@ApiTags('AI Trip Planner')
@Controller('ai-trip-planner')
export class AiTripPlannerController {
  constructor(private readonly aiTripPlannerService: AiTripPlannerService) {}

  @ApiBearerAuth()
  @Get('sessions')
  @ApiOperation({
    summary: 'List chat sessions of current user (base endpoint)',
  })
  findMySessions(@CurrentUser() user: JwtPayload) {
    return this.aiTripPlannerService.findMySessions(user.sub);
  }

  @OptionalAuth()
  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({
    summary:
      'Generate a DB-grounded Morning/Noon/Afternoon itinerary from user preferences (AV-21)',
  })
  chat(@Body() dto: SendChatMessageDto, @CurrentUser() user?: JwtPayload) {
    return this.aiTripPlannerService.chat(dto, user?.sub);
  }

  @OptionalAuth()
  @Post('nearby-places')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary:
      'Fetch on-demand AI-suggested hotels or restaurants with reference prices',
  })
  suggestNearbyPlaces(@Body() dto: NearbyPlacesDto) {
    return this.aiTripPlannerService.suggestNearbyPlaces(dto);
  }
}
