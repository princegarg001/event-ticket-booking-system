import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { type Response } from 'express';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { type AuthenticatedUser, CurrentUser } from '../../auth/interface/current-user.decorator';
import { BookTickets } from '../application/book-tickets.use-case';
import { CancelBooking } from '../application/cancel-booking.use-case';
import { ListMyBookings } from '../application/list-my-bookings.use-case';
import { type Page } from '../../shared/application/page';
import { type BookingView } from '../application/booking.view';
import { CreateBookingDto } from './dto/create-booking.dto';
import { MyBookingsQuery } from './dto/my-bookings.query';
import { IdempotencyKey } from './idempotency-key.decorator';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookTickets: BookTickets,
    private readonly cancelBooking: CancelBooking,
    private readonly listMyBookings: ListMyBookings,
  ) {}

  @Get('me')
  mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MyBookingsQuery,
  ): Promise<Page<BookingView>> {
    return this.listMyBookings.execute(user.id, query.toPageRequest(), query.status);
  }

  /** A replay answers exactly like the original (201 + same body), flagged by a header. */
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Makes the request safe to retry: a repeat returns the original booking.',
  })
  @Post()
  async book(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
    @IdempotencyKey() idempotencyKey: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<BookingView> {
    const result = await this.bookTickets.execute({
      userId: user.id,
      eventId: dto.eventId,
      tickets: dto.tickets,
      idempotencyKey,
    });
    response.setHeader('Idempotent-Replayed', String(result.replayed));
    return result.booking;
  }

  /** A state transition, not a deletion: the record stays for history. */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ): Promise<BookingView> {
    return this.cancelBooking.execute({ bookingId, userId: user.id });
  }
}
