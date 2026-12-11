import { IsInt, IsUUID, Max, Min } from 'class-validator';
import { MAX_SEATS } from '../../../events/interface/dto/create-event.dto';

export class CreateBookingDto {
  @IsUUID()
  eventId!: string;

  /** Whole number of tickets; strings such as "2" are rejected, not coerced. */
  @IsInt()
  @Min(1)
  @Max(MAX_SEATS)
  tickets!: number;
}
