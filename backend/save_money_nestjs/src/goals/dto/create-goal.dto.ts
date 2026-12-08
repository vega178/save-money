import { IsDateString, IsIn, IsNumber, IsOptional, IsPositive, IsString, Length, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GOAL_KINDS, GOAL_STATUSES, GoalKind, GoalStatus } from '../entities/goal.entity';

export class CreateGoalDto {
  @ApiProperty({ example: 'Emergency fund' })
  @IsString()
  @Length(1, 120)
  name: string;

  @ApiProperty({ example: 6000000, description: 'Amount to save' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  targetAmount: number;

  @ApiPropertyOptional({ example: 'COP', description: 'ISO 4217 currency code. Defaults to COP.' })
  @IsString()
  @Length(3, 3)
  @IsOptional()
  currency?: string;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsDateString()
  @IsOptional()
  targetDate?: string;

  @ApiPropertyOptional({ enum: GOAL_KINDS, default: 'standard', description: "'castle' makes this the protected emergency fund (one per user)." })
  @IsIn(GOAL_KINDS as unknown as string[])
  @IsOptional()
  kind?: GoalKind;
}

export class UpdateGoalDto {
  @ApiPropertyOptional({ example: 'Emergency fund' })
  @IsString()
  @Length(1, 120)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 6000000 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  @IsOptional()
  targetAmount?: number;

  @ApiPropertyOptional({ example: 'COP' })
  @IsString()
  @Length(3, 3)
  @IsOptional()
  currency?: string;

  @ApiPropertyOptional({ example: '2027-06-30', nullable: true })
  @IsDateString()
  @IsOptional()
  targetDate?: string | null;

  @ApiPropertyOptional({ enum: GOAL_STATUSES })
  @IsIn(GOAL_STATUSES as unknown as string[])
  @MaxLength(16)
  @IsOptional()
  status?: GoalStatus;
}
