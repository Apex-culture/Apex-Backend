import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export type CommentSortOrder = 'newest' | 'oldest' | 'top';

export class GetCommentsQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({
    default: 'newest',
    enum: ['newest', 'oldest', 'top'],
  })
  @IsOptional()
  @IsIn(['newest', 'oldest', 'top'])
  sort: CommentSortOrder = 'newest';
}
