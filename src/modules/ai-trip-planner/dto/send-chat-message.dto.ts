import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class SendChatMessageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiPropertyOptional({
    description:
      'Preloaded craft village ID when launched from AV-14 detail page',
  })
  @IsOptional()
  @IsUUID()
  villageId?: string;

  @ApiProperty({
    example: 'Lên lịch trình 1 ngày tham quan Làng chiếu Định Yên',
    maxLength: 500,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập yêu cầu lịch trình.' })
  @MaxLength(500, { message: 'Yêu cầu tối đa 500 ký tự.' })
  content: string;
}
