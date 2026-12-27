import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import {
  SearchQueryDto,
  SearchSuggestionsQueryDto,
} from '../dto/search-query.dto';
import { SearchService } from '../services/search.service';

@ApiTags('Public Search')
@Controller('public/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get('suggestions')
  @ApiOperation({
    summary: 'Autocomplete suggestions for published craft villages and posts',
  })
  @ApiOkResponse({ description: 'List of matching village/post suggestions' })
  getSuggestions(@Query() query: SearchSuggestionsQueryDto) {
    return this.searchService.getSuggestions(query.q, query.limit ?? 8);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Full keyword search across craft villages and published posts',
  })
  @ApiOkResponse({
    description: 'Synchronized search results with featured fallback',
  })
  search(@Query() query: SearchQueryDto) {
    return this.searchService.search(query.q);
  }
}
