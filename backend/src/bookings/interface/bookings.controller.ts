import { Body, Controller, Post, Res } from '@nestjs/common';
import { type Response } from 'express';
import { type AuthenticatedUser, CurrentUser } from '../../auth/interface/current-user.decorator';
import { BookTickets } from '../application/book-tickets.use-case';
import { type BookingView } from '../application/booking.view';
import { CreateBookingDto } from './dto/create-booking.dto';
import { IdempotencyKey } from './idempotency-key.decorator';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookTickets: BookTickets) {}

  /** A replay answers exactly like the original (201 + same body), flagged by a header. */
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
}
