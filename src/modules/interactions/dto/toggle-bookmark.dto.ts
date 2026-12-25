import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';

export enum BookmarkTargetType {
  POST = 'POST',
  CRAFT_VILLAGE = 'CRAFT_VILLAGE',
}

export class ToggleBookmarkDto {
  @ApiProperty({ name: 'target_type', enum: BookmarkTargetType })
  @IsEnum(BookmarkTargetType)
  target_type: BookmarkTargetType;

  @ApiProperty()
  @IsUUID()
  target_id: string;
}
