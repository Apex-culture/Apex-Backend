import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export const SHARE_CAPTION_MAX_LENGTH = 500;

export class SharePostDto {
  @ApiPropertyOptional({
    description:
      'Optional personal note/caption when reposting to personal profile',
    maxLength: SHARE_CAPTION_MAX_LENGTH,
    example: 'Kinh nghiệm đi làng nghề này quá hay, lưu lại cuối tuần đi thử!',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Lời chia sẻ phải là chuỗi ký tự.' })
  @MaxLength(SHARE_CAPTION_MAX_LENGTH, {
    message: `Lời chia sẻ tối đa ${SHARE_CAPTION_MAX_LENGTH} ký tự.`,
  })
  caption?: string;
}
