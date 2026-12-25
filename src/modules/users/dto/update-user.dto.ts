import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Nguyễn Văn A', minLength: 2, maxLength: 80 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Tên hiển thị phải có ít nhất 2 ký tự.' })
  @MaxLength(80, { message: 'Tên hiển thị tối đa 80 ký tự.' })
  fullName?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/avatar.jpg',
    description: 'HTTP(S) URL or base64 image data URI from device upload',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value,
  )
  @IsString()
  @MaxLength(2_500_000, {
    message: 'Ảnh đại diện vượt quá dung lượng cho phép.',
  })
  @Matches(/^(https?:\/\/.+|data:image\/(png|jpeg|jpg|webp);base64,.+)$/i, {
    message: 'Đường dẫn hoặc dữ liệu ảnh đại diện không hợp lệ.',
  })
  avatarUrl?: string | null;

  @ApiPropertyOptional({
    example: 'Người yêu thích văn hóa làng nghề Việt Nam',
    maxLength: 300,
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(300, { message: 'Tiểu sử ngắn tối đa 300 ký tự.' })
  bio?: string | null;
}
