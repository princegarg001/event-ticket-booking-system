import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '../../../shared/interface/page-query.dto';
import { type BookingStatus } from '../../domain/booking';

export class MyBookingsQuery extends PageQueryDto {
  @IsOptional()
  @IsIn(['CONFIRMED', 'CANCELLED'])
  status?: BookingStatus;
}
