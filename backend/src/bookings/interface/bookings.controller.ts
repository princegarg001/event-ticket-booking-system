import { Body, Controller, Post } from '@nestjs/common';
import { type AuthenticatedUser, CurrentUser } from '../../auth/interface/current-user.decorator';
import { BookTickets } from '../application/book-tickets.use-case';
import { type BookingView } from '../application/booking.view';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookTickets: BookTickets) {}

  @Post()
  book(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingView> {
    return this.bookTickets.execute({
      userId: user.id,
      eventId: dto.eventId,
      tickets: dto.tickets,
    });
  }
}
