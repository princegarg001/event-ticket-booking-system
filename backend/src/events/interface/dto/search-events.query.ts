import { Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PageQueryDto } from '../../../shared/interface/page-query.dto';
import { type EventSearchFilters } from '../../application/search-events.use-case';
import { MAX_PRICE_CENTS } from './create-event.dto';

export class SearchEventsQuery extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  venue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  /** Earliest start time (inclusive), ISO-8601. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  /** Latest start time (inclusive), ISO-8601. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_CENTS)
  minPriceCents?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_CENTS)
  maxPriceCents?: number;

  toFilters(): EventSearchFilters {
    const { name, venue, category, from, to, minPriceCents, maxPriceCents } = this;
    return { name, venue, category, from, to, minPriceCents, maxPriceCents };
  }
}
