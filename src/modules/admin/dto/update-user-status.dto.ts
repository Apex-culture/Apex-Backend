import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({
    description:
      'Trạng thái kích hoạt tài khoản (true: hoạt động, false: bị khóa)',
    example: false,
  })
  @IsBoolean()
  isActive!: boolean;
}
