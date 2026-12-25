import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
  ValidateIf,
} from 'class-validator';

export enum RegisterAccountType {
  MEMBER = 'MEMBER',
  ARTISAN = 'ARTISAN',
}

export class RegisterDto {
  @ApiProperty({ example: 'nguyen.van.a@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPassword123!', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiPropertyOptional({
    enum: RegisterAccountType,
    default: RegisterAccountType.MEMBER,
  })
  @IsOptional()
  @IsEnum(RegisterAccountType)
  accountType?: RegisterAccountType = RegisterAccountType.MEMBER;

  @ApiPropertyOptional({ example: '0905 412 868' })
  @ValidateIf((o: RegisterDto) => o.accountType === RegisterAccountType.ARTISAN)
  @IsString()
  @MinLength(9)
  phoneNumber?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  craftVillageId?: string;

  @ApiPropertyOptional({ example: 'gom-thanh-ha' })
  @IsOptional()
  @IsString()
  craftVillageSlug?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  craftTypeId?: string;

  @ApiPropertyOptional({ example: 'Nghề Gốm — Làng gốm Thanh Hà (Quảng Nam)' })
  @ValidateIf((o: RegisterDto) => o.accountType === RegisterAccountType.ARTISAN)
  @IsString()
  @MinLength(2)
  craftVillageType?: string;

  @ApiPropertyOptional({ example: 'Nghệ nhân làm gốm' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  artisanTitle?: string;

  @ApiPropertyOptional({ example: 'Khối 5, phường Thanh Hà, Hội An' })
  @IsOptional()
  @IsString()
  workshopAddress?: string;

  @ApiPropertyOptional({ example: 'GPKD-QN-2026-001' })
  @IsOptional()
  @IsString()
  businessLicenseNumber?: string;

  @ApiPropertyOptional({ example: 'giay-phep-ho-kinh-doanh-gom.jpg' })
  @ValidateIf((o: RegisterDto) => o.accountType === RegisterAccountType.ARTISAN)
  @IsString()
  @MinLength(1)
  businessLicenseUrl?: string;
}
