import { IsInt, Max, Min } from 'class-validator';
import { MAX_SEATS } from './create-event.dto';

export class AddSeatsDto {
  @IsInt()
  @Min(1)
  @Max(MAX_SEATS)
  count!: number;
}
