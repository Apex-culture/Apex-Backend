import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Region } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ItineraryScheduleItemDto {
  @ApiProperty({ example: 'morning' })
  @IsString()
  @IsNotEmpty()
  period: string;

  @ApiProperty({ example: 'Buổi sáng' })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ example: '08:30 – 11:30' })
  @IsString()
  @IsNotEmpty()
  timeRange: string;

  @ApiProperty({ example: 'Tham quan Làng gốm Thanh Hà' })
  @IsString()
  @IsNotEmpty()
  activity: string;

  @ApiPropertyOptional({ example: 'lang-gom-thanh-ha' })
  @IsOptional()
  @IsString()
  villageSlug?: string;
}

export class CreateItineraryDto {
  @ApiProperty({ example: 'Lịch trình Làng gốm Thanh Hà 1 ngày' })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề lịch trình không được để trống.' })
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional({ example: 'Lịch trình trải nghiệm gốm và ẩm thực.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: Region })
  @IsOptional()
  @IsEnum(Region)
  region?: Region;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  durationDays?: number;

  @ApiPropertyOptional({ example: 500000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedBudget?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiProperty({ type: [ItineraryScheduleItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItineraryScheduleItemDto)
  scheduleData: ItineraryScheduleItemDto[];
}
