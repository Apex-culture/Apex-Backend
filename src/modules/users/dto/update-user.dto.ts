import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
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

  @ApiPropertyOptional({ example: 'nguyen.van.a@example.com' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Email không đúng định dạng.' })
  email?: string;

  @ApiPropertyOptional({ example: '0901234567' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? null
      : typeof value === 'string'
        ? value.trim()
        : value,
  )
  @IsString()
  @Matches(/^[0-9+\s()-]{8,20}$/, {
    message: 'Số điện thoại phải từ 8–20 ký tự số hợp lệ.',
  })
  phoneNumber?: string | null;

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
    example: 'https://example.com/cover.jpg',
    description: 'HTTP(S) URL or base64 image data URI for profile cover',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value,
  )
  @IsString()
  @MaxLength(2_500_000, {
    message: 'Ảnh bìa vượt quá dung lượng cho phép.',
  })
  @Matches(/^(https?:\/\/.+|data:image\/(png|jpeg|jpg|webp);base64,.+)$/i, {
    message: 'Đường dẫn hoặc dữ liệu ảnh bìa không hợp lệ.',
  })
  coverUrl?: string | null;

  @ApiPropertyOptional({
    example: 'Người yêu thích văn hóa làng nghề Việt Nam',
    maxLength: 300,
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(300, { message: 'Tiểu sử ngắn tối đa 300 ký tự.' })
  bio?: string | null;

  @ApiPropertyOptional({ minLength: 8 })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Mật khẩu hiện tại phải có ít nhất 8 ký tự.' })
  currentPassword?: string;

  @ApiPropertyOptional({ minLength: 8, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới phải có ít nhất 8 ký tự.' })
  @MaxLength(100, { message: 'Mật khẩu mới tối đa 100 ký tự.' })
  newPassword?: string;
}
