import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Region, VillageStatus } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateCraftVillageDto {
  @ApiProperty()
  @IsUUID()
  craftTypeId: string;

  @ApiProperty({ example: 'Làng gốm Bát Tràng' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'lang-gom-bat-trang' })
  @IsString()
  slug: string;

  @ApiProperty({ example: 'Xã Bát Tràng, Huyện Gia Lâm' })
  @IsString()
  address: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsString()
  province: string;

  @ApiProperty({ enum: Region, example: Region.NORTH })
  @IsEnum(Region)
  region: Region;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shortDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 20.9765 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ example: 105.9154 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ example: '08:00 - 17:30' })
  @IsOptional()
  @IsString()
  openingHours?: string;

  @ApiPropertyOptional({ example: 150000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 180 })
  @IsOptional()
  @IsInt()
  @Min(0)
  visitDurationMinutes?: number;

  @ApiPropertyOptional({ enum: VillageStatus, default: VillageStatus.ACTIVE })
  @IsOptional()
  @IsEnum(VillageStatus)
  status?: VillageStatus;
}
