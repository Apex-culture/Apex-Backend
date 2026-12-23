import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class SendChatMessageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiProperty({
    example: 'Gợi ý lịch trình tham quan làng gốm ở Hà Nội trong 1 ngày',
  })
  @IsString()
  @MinLength(1)
  content: string;
}
