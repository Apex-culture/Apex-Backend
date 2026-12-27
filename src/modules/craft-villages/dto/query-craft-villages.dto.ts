import { ApiPropertyOptional } from '@nestjs/swagger';
import { Region } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class QueryCraftVillagesDto {
  @ApiPropertyOptional({ enum: Region, description: 'Filter by region' })
  @IsOptional()
  @IsEnum(Region)
  region?: Region;

  @ApiPropertyOptional({ description: 'Filter by craft type UUID' })
  @IsOptional()
  @IsUUID()
  craftTypeId?: string;

  @ApiPropertyOptional({
    description: 'Search by village name, province, or address',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
