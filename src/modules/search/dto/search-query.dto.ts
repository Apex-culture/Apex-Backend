import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class SearchQueryDto {
  @ApiPropertyOptional({
    description:
      'Search keyword (supports Vietnamese with or without diacritics)',
    example: 'gom thanh ha',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;
}

export class SearchSuggestionsQueryDto extends SearchQueryDto {
  @ApiPropertyOptional({
    description: 'Maximum number of suggestions to return',
    default: 8,
    minimum: 1,
    maximum: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number = 8;
}
