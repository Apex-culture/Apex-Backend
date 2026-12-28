import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export const COMMENT_MAX_LENGTH = 500;

export class CreatePostCommentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @ApiProperty({
    example: 'Cho mình hỏi làng gốm Thanh Hà mở cửa từ mấy giờ ạ?',
    maxLength: COMMENT_MAX_LENGTH,
  })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung bình luận không được để trống.' })
  @MinLength(1, { message: 'Nội dung bình luận không được để trống.' })
  @MaxLength(COMMENT_MAX_LENGTH, {
    message: `Bình luận tối đa ${COMMENT_MAX_LENGTH} ký tự.`,
  })
  content: string;
}

export class CreateCommentDto extends CreatePostCommentDto {
  @ApiProperty()
  @IsUUID()
  postId: string;
}
