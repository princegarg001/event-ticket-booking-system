import { type EventRepository } from '../../events/application/event.repository';
import { EventNotFoundError } from '../../events/domain/event.errors';
import { type Clock } from '../../shared/application/clock';
import { retryOnConflict } from '../../shared/application/retry-on-conflict';
import { BookingNotFoundError } from '../domain/booking.errors';
import { type BookingRepository } from './booking.repository';
import { summariseEvent, toBookingView, type BookingView } from './booking.view';

export interface CancelBookingCommand {
  bookingId: string;
  userId: string;
}

export class CancelBooking {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  execute(command: CancelBookingCommand): Promise<BookingView> {
    return retryOnConflict(async () => {
      const booking = await this.bookings.findById(command.bookingId);
      if (!booking) throw new BookingNotFoundError();
      const event = await this.events.findById(booking.eventId);
      if (!event) throw new EventNotFoundError();

      const now = this.clock.now();
      booking.cancel(command.userId, event.startsAt, now);
      await this.bookings.cancelWithSeatRelease(booking);
      return toBookingView(booking, summariseEvent(event), now);
    });
  }
}
