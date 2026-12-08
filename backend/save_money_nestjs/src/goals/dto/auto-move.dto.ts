import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AUTO_MOVE_FREQUENCIES, AutoMoveFrequency } from '../entities/auto-move-rule.entity';

export class UpsertAutoMoveDto {
  @ApiProperty({ example: 100000, description: 'Amount to move each time' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({ enum: AUTO_MOVE_FREQUENCIES })
  @IsIn(AUTO_MOVE_FREQUENCIES as unknown as string[])
  frequency: AutoMoveFrequency;

  @ApiPropertyOptional({ example: 5, description: 'weekly only: 0 = Sunday … 6 = Saturday' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  @IsOptional()
  weekday?: number;

  @ApiPropertyOptional({ example: [15, 30], description: 'monthly only: one or two days, 1–31 (paydays)' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(31, { each: true })
  @IsOptional()
  daysOfMonth?: number[];
}

export class PauseAutoMoveDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  paused: boolean;
}
