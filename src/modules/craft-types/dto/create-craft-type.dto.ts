import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateCraftTypeDto {
  @ApiProperty({ example: 'Gốm sứ' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'gom-su' })
  @IsString()
  @MaxLength(100)
  slug: string;

  @ApiPropertyOptional({ example: 'Nghề làm gốm truyền thống' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl()
  iconUrl?: string;
}
