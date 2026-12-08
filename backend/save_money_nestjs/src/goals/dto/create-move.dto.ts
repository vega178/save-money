import { IsDateString, IsIn, IsNumber, IsOptional, IsPositive, IsString, Length, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DEPOSIT_SOURCES, MoveSource } from '../entities/move.entity';

export class CreateMoveDto {
  @ApiProperty({ example: 50000, description: 'Amount saved in this move' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({ enum: DEPOSIT_SOURCES, default: 'manual' })
  @IsIn(DEPOSIT_SOURCES as unknown as string[])
  @IsOptional()
  source?: MoveSource;

  @ApiPropertyOptional({ example: '2026-12-07', description: 'Defaults to today' })
  @IsDateString()
  @IsOptional()
  date?: string;
}

export class CreateWithdrawalDto {
  @ApiProperty({ example: 300000, description: 'Amount to take out (positive). Cannot exceed what the goal holds.' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({ example: 'Car repair', description: 'Why the money is needed. Required for the Castle.' })
  @IsString()
  @Length(1, 200)
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ example: 'Emergency fund', description: "The Castle's name, typed again to confirm. Required for the Castle." })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  confirmName?: string;
}
