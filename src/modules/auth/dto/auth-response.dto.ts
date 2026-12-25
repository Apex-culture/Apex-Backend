import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, VerificationStatus } from '@prisma/client';

export class AuthArtisanProfileDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Nghệ nhân làm gốm' })
  craftName: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  craftVillageId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  craftTypeId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  businessLicenseUrl?: string | null;

  @ApiProperty({
    enum: VerificationStatus,
    example: VerificationStatus.PENDING,
  })
  verificationStatus: VerificationStatus;
}

export class AuthUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'nguyen.van.a@example.com' })
  email: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  fullName: string;

  @ApiPropertyOptional({ example: '0905 412 868', nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.MEMBER })
  role: UserRole;

  @ApiPropertyOptional({ nullable: true })
  avatarUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  bio?: string | null;

  @ApiPropertyOptional({ type: AuthArtisanProfileDto, nullable: true })
  artisanProfile?: AuthArtisanProfileDto | null;
}

export class AuthTokensResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty({ type: AuthUserDto })
  user: AuthUserDto;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  revoked: boolean;
}
