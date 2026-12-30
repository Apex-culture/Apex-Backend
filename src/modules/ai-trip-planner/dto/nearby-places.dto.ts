import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class NearbyPlacesDto {
  @ApiProperty({ enum: ['hotel', 'restaurant'], example: 'hotel' })
  @IsIn(['hotel', 'restaurant'])
  type: 'hotel' | 'restaurant';

  @ApiProperty({ example: 'Quảng Nam' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng cung cấp tỉnh/thành phố.' })
  @MaxLength(80)
  province: string;

  @ApiPropertyOptional({ example: 'Làng gốm Thanh Hà' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  villageName?: string;

  @ApiPropertyOptional({ example: '≤ 1.000.000đ' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  budget?: string;
}
