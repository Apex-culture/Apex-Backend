import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class TripIntakeDto {
  @ApiPropertyOptional({ example: 'TP. Đà Nẵng' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  departureLocation?: string;

  @ApiPropertyOptional({ example: 16.0544 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  departureLat?: number;

  @ApiPropertyOptional({ example: 108.2022 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  departureLng?: number;

  @ApiPropertyOptional({ example: ['Quảng Nam', 'Đà Nẵng'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  destinationProvinces?: string[];

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  durationDays?: number;

  @ApiPropertyOptional({ example: '08:00 (Ngày 1)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  startTime?: string;

  @ApiPropertyOptional({ example: '17:30 (Ngày 1)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  endTime?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  participantsCount?: number;

  @ApiPropertyOptional({ example: '500.000đ / người' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  budget?: string;

  @ApiPropertyOptional({ example: 'Xe máy' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  transportMode?: string;

  @ApiPropertyOptional({ example: 'Máy bay' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  intercityTransport?: string;

  @ApiPropertyOptional({ example: 'Thuê xe máy' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  localTransport?: string;

  @ApiPropertyOptional({
    enum: ['shorten_days', 'budget_optimize', 'show_deficit'],
  })
  @IsOptional()
  @IsIn(['shorten_days', 'budget_optimize', 'show_deficit'])
  budgetStrategy?: 'shorten_days' | 'budget_optimize' | 'show_deficit';

  @ApiPropertyOptional({ example: 'Ẩm thực địa phương, quán bình dân' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  diningPreference?: string;

  @ApiPropertyOptional({ example: 'Nghỉ trưa gần khu vực tham quan' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  restPreference?: string;

  @ApiPropertyOptional({
    example: ['Làm thủ công', 'Tìm hiểu văn hóa', 'Chụp ảnh check-in'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  activityInterests?: string[];

  @ApiPropertyOptional({
    description: 'Selected craft village UUIDs from database',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  desiredVillageIds?: string[];

  @ApiPropertyOptional({ example: ['Phố cổ Hội An'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  desiredPlaces?: string[];
}

export class ChatHistoryItemDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsString()
  role: 'user' | 'assistant';

  @ApiProperty()
  @IsString()
  @MaxLength(1500)
  content: string;
}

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
    maxLength: 1200,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập yêu cầu lịch trình.' })
  @MaxLength(1200, { message: 'Yêu cầu tối đa 1200 ký tự.' })
  content: string;

  @ApiPropertyOptional({ type: TripIntakeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TripIntakeDto)
  intake?: TripIntakeDto;

  @ApiPropertyOptional({ type: [ChatHistoryItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ChatHistoryItemDto)
  history?: ChatHistoryItemDto[];
}
