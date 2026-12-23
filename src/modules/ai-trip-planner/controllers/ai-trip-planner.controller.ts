import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { AiTripPlannerService } from '../services/ai-trip-planner.service';

@ApiTags('AI Trip Planner')
@ApiBearerAuth()
@Controller('ai-trip-planner')
export class AiTripPlannerController {
  constructor(private readonly aiTripPlannerService: AiTripPlannerService) {}

  @Get('sessions')
  @ApiOperation({
    summary: 'List chat sessions of current user (base endpoint)',
  })
  findMySessions(@CurrentUser() user: JwtPayload) {
    return this.aiTripPlannerService.findMySessions(user.sub);
  }
}
