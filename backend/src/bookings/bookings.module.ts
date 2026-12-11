import { Module } from '@nestjs/common';
import { EVENT_REPOSITORY, type EventRepository } from '../events/application/event.repository';
import { EventsModule } from '../events/events.module';
import { CLOCK, type Clock } from '../shared/application/clock';
import { BookTickets } from './application/book-tickets.use-case';
import { CancelBooking } from './application/cancel-booking.use-case';
import { ListMyBookings } from './application/list-my-bookings.use-case';
import { BOOKING_REPOSITORY, type BookingRepository } from './application/booking.repository';
import { PrismaBookingRepository } from './infrastructure/prisma-booking.repository';
import { BookingsController } from './interface/bookings.controller';

@Module({
  imports: [EventsModule],
  controllers: [BookingsController],
  providers: [
    { provide: BOOKING_REPOSITORY, useClass: PrismaBookingRepository },
    {
      provide: BookTickets,
      inject: [EVENT_REPOSITORY, BOOKING_REPOSITORY, CLOCK],
      useFactory: (events: EventRepository, bookings: BookingRepository, clock: Clock) =>
        new BookTickets(events, bookings, clock),
    },
    {
      provide: CancelBooking,
      inject: [EVENT_REPOSITORY, BOOKING_REPOSITORY, CLOCK],
      useFactory: (events: EventRepository, bookings: BookingRepository, clock: Clock) =>
        new CancelBooking(events, bookings, clock),
    },
    {
      provide: ListMyBookings,
      inject: [BOOKING_REPOSITORY, CLOCK],
      useFactory: (bookings: BookingRepository, clock: Clock) =>
        new ListMyBookings(bookings, clock),
    },
  ],
})
export class BookingsModule {}
