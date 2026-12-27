import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MediaType, PostStatus, Region } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class PostMediaItemDto {
  @ApiProperty({ enum: MediaType, example: MediaType.IMAGE })
  @IsEnum(MediaType)
  mediaType: MediaType;

  @ApiProperty({ example: 'https://example.com/photo.jpg' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  url: string;

  @ApiPropertyOptional({ example: 'Bàn xoay gốm tại xưởng' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  caption?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  sortOrder?: number;
}

export class PostEvidenceItemDto {
  @ApiProperty({ example: 'Phỏng vấn Nghệ nhân Trần Văn Bảy' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ example: 'https://hoianheritage.net/thanh-ha' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  sourceUrl?: string;

  @ApiPropertyOptional({ example: '/uploads/proof-01.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Trần Văn Bảy' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  artisanInterviewed?: string;

  @ApiPropertyOptional({
    example: 'Ảnh chụp thực tế ngày 27/12/2026 tại xưởng gốm',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class CreatePostDto {
  @ApiPropertyOptional({
    enum: PostStatus,
    default: PostStatus.PUBLISHED,
    description:
      'PUBLISHED để đăng lên bảng tin (chờ Admin xác minh), PRIVATE để lưu nháp/riêng tư.',
  })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @ApiPropertyOptional({
    description:
      'UUID của làng nghề có sẵn (không dùng chung với đề xuất làng mới)',
  })
  @IsOptional()
  @IsUUID()
  villageId?: string;

  @ApiPropertyOptional({ example: 'Làng nghề đan lát Tăng Tiến' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  proposedVillageName?: string;

  @ApiPropertyOptional({ example: 'Bắc Giang' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  proposedVillageProvince?: string;

  @ApiPropertyOptional({ enum: Region })
  @IsOptional()
  @IsEnum(Region)
  proposedVillageRegion?: Region;

  @ApiProperty({ example: 'Hành trình khám phá gốm Bát Tràng' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ example: 'Nội dung chia sẻ trải nghiệm...' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  content?: string;

  @ApiPropertyOptional({ type: [PostMediaItemDto], maxItems: 11 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(11)
  @ValidateNested({ each: true })
  @Type(() => PostMediaItemDto)
  media?: PostMediaItemDto[];

  @ApiPropertyOptional({ type: [PostEvidenceItemDto], maxItems: 5 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => PostEvidenceItemDto)
  evidences?: PostEvidenceItemDto[];
}
