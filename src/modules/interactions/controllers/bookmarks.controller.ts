import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/interfaces/api-response.interface';
import { GetBookmarksQueryDto } from '../dto/get-bookmarks-query.dto';
import { ToggleBookmarkDto } from '../dto/toggle-bookmark.dto';
import { InteractionsService } from '../services/interactions.service';

@ApiTags('Bookmarks')
@ApiBearerAuth()
@Controller('bookmarks')
export class BookmarksController {
  constructor(private readonly interactionsService: InteractionsService) {}

  @Post('toggle')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle a post or craft village bookmark' })
  toggle(@CurrentUser() user: JwtPayload, @Body() dto: ToggleBookmarkDto) {
    return this.interactionsService.toggleBookmark(
      user.sub,
      dto.target_type,
      dto.target_id,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get the current user bookmarks' })
  getBookmarks(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetBookmarksQueryDto,
  ) {
    return this.interactionsService.getBookmarks(
      user.sub,
      query.type,
      query.page,
      query.limit,
    );
  }
}
