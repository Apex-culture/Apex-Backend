import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArtisanProofType } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class RequestArtisanVerificationDto {
  @ApiProperty({ example: '0905 412 868' })
  @IsString()
  @MinLength(9)
  phoneNumber: string;

  @ApiProperty({ example: 'Làng gốm Thanh Hà (Quảng Nam)' })
  @IsString()
  @MinLength(2)
  craftVillageType: string;

  @ApiPropertyOptional({ example: 'Nghệ nhân làm gốm' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  artisanTitle?: string;

  @ApiPropertyOptional({ example: 15, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  yearsOfExperience?: number;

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

  @ApiPropertyOptional({
    enum: ArtisanProofType,
    default: ArtisanProofType.WORKSHOP_PHOTO,
  })
  @IsOptional()
  @IsEnum(ArtisanProofType)
  proofType?: ArtisanProofType = ArtisanProofType.WORKSHOP_PHOTO;

  @ApiPropertyOptional({ example: 'GPKD-QN-2026-001' })
  @IsOptional()
  @IsString()
  businessLicenseNumber?: string;

  @ApiProperty({ example: 'anh-xuong-gom-thanh-ha.jpg' })
  @IsString()
  @MinLength(1)
  businessLicenseUrl: string;
}
