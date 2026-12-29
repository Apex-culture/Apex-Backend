import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class RequestArtisanVerificationDto {
  @ApiProperty({ example: '0905 412 868' })
  @IsString()
  @MinLength(9)
  phoneNumber: string;

  @ApiProperty({ example: 'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)' })
  @IsString()
  @MinLength(2)
  craftVillageType: string;

  @ApiPropertyOptional({ example: 'Nghệ nhân làm gốm' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  artisanTitle?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  craftVillageId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  craftTypeId?: string;

  @ApiPropertyOptional({ example: 'Khối 5, phường Thanh Hà, Hội An' })
  @IsOptional()
  @IsString()
  workshopAddress?: string;

  @ApiPropertyOptional({ example: 'GPKD-QN-2026-001' })
  @IsOptional()
  @IsString()
  businessLicenseNumber?: string;

  @ApiProperty({ example: 'giay-phep-ho-kinh-doanh-gom.jpg' })
  @IsString()
  @MinLength(1)
  businessLicenseUrl: string;
}
