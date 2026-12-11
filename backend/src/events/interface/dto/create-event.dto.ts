import { Type } from 'class-transformer';
import {
  IsDate,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../../shared/interface/transforms';

export const MAX_PRICE_CENTS = 100_000_000; // 1,000,000.00 — guards against typos, not a rule
export const MAX_SEATS = 1_000_000;

export class CreateEventDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  venue!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  category!: string;

  /** ISO-8601 timestamp, e.g. 2030-02-01T19:30:00Z */
  @Type(() => Date)
  @IsDate()
  startsAt!: Date;

  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_CENTS)
  priceCents!: number;

  @IsInt()
  @Min(0)
  @Max(MAX_SEATS)
  totalSeats!: number;
}
