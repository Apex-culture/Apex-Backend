import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { COMMENT_MAX_LENGTH } from './create-comment.dto';

export class UpdateCommentDto {
  @ApiProperty({
    example: 'Làng gốm Thanh Hà mở cửa từ 8h sáng đến 17h30 nhé bạn!',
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
