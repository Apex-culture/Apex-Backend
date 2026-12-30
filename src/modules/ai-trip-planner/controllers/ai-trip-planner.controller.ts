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
import { Public } from '../../../common/decorators/public.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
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

  @Public()
  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({
    summary:
      'Generate a DB-grounded Morning/Noon/Afternoon itinerary from user preferences (AV-21)',
  })
  chat(@Body() dto: SendChatMessageDto) {
    return this.aiTripPlannerService.chat(dto);
  }
}
