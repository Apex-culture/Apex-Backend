import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class TogglePostInteractionDto {
  @ApiProperty()
  @IsUUID()
  postId: string;
}
