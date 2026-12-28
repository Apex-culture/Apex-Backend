import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportReason, ReportTargetType } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const REPORT_DESCRIPTION_MAX_LENGTH = 300;

export class ReportCommentDto {
  @ApiProperty({ enum: ReportReason })
  @IsEnum(ReportReason, { message: 'Lý do báo cáo không hợp lệ.' })
  reason: ReportReason;

  @ApiPropertyOptional({
    example: 'Thông tin giờ mở cửa làng nghề chưa chính xác.',
    maxLength: REPORT_DESCRIPTION_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(REPORT_DESCRIPTION_MAX_LENGTH, {
    message: `Ghi chú tối đa ${REPORT_DESCRIPTION_MAX_LENGTH} ký tự.`,
  })
  description?: string;
}

export class CreateReportDto extends ReportCommentDto {
  @ApiProperty({ enum: ReportTargetType })
  @IsEnum(ReportTargetType, { message: 'Loại đối tượng báo cáo không hợp lệ.' })
  targetType: ReportTargetType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  postId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  commentId?: string;
}
