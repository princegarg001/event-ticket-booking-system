import { type EventRepository } from '../../events/application/event.repository';
import { EventNotFoundError } from '../../events/domain/event.errors';
import { type Clock } from '../../shared/application/clock';
import { retryOnConflict } from '../../shared/application/retry-on-conflict';
import { Booking } from '../domain/booking';
import { TicketCount } from '../domain/ticket-count';
import { type BookingRepository } from './booking.repository';
import { summariseEvent, toBookingView, type BookingView } from './booking.view';

export interface BookTicketsCommand {
  userId: string;
  eventId: string;
  tickets: number;
}

/** Retries are cheap (one read + one conditional write), so allow a few under contention. */
const MAX_ATTEMPTS = 5;

export class BookTickets {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async execute(command: BookTicketsCommand): Promise<BookingView> {
    const tickets = TicketCount.of(command.tickets);
    return retryOnConflict(async () => {
      const event = await this.events.findById(command.eventId);
      if (!event) throw new EventNotFoundError();

      const now = this.clock.now();
      // Domain rules first, for precise errors; the atomic write re-checks them in the database.
      const booking = Booking.place({ userId: command.userId, event, tickets, now });
      await this.bookings.placeWithSeatReservation(booking);
      return toBookingView(booking, summariseEvent(event), now);
    }, MAX_ATTEMPTS);
  }
}
