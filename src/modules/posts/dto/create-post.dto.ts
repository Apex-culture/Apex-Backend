import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Region } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class CreatePostDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  villageId?: string;

  @ApiPropertyOptional({ example: 'Làng nghề đan lát Tăng Tiến' })
  @IsOptional()
  @IsString()
  proposedVillageName?: string;

  @ApiPropertyOptional({ example: 'Bắc Giang' })
  @IsOptional()
  @IsString()
  proposedVillageProvince?: string;

  @ApiPropertyOptional({ enum: Region })
  @IsOptional()
  @IsEnum(Region)
  proposedVillageRegion?: Region;

  @ApiProperty({ example: 'Hành trình khám phá gốm Bát Tràng' })
  @IsString()
  @MinLength(5)
  title: string;

  @ApiProperty({ example: 'Nội dung chia sẻ trải nghiệm...' })
  @IsString()
  @MinLength(10)
  content: string;
}
