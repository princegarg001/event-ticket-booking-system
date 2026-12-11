import { type InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { type BookingRepository } from '../application/booking.repository';
import { Booking } from '../domain/booking';
import { SeatReservationConflictError } from '../domain/booking.errors';

type Hook = () => Promise<void>;

/** Shares state with the in-memory event store, so seat reservation is atomic like SQL. */
export class InMemoryBookingRepository implements BookingRepository {
  private readonly rows = new Map<string, Booking>();
  private beforeReservationHooks: Hook[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async placeWithSeatReservation(booking: Booking): Promise<void> {
    await this.beforeReservationHooks.shift()?.();
    this.events.mutate(booking.eventId, (event) => {
      if (!event || !event.price.equals(booking.unitPrice))
        throw new SeatReservationConflictError();
      try {
        event.book(booking.tickets, booking.createdAt);
      } catch {
        throw new SeatReservationConflictError();
      }
    });
    this.rows.set(booking.id, Booking.restore(booking.snapshot()));
  }

  findById(id: string): Promise<Booking | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row ? Booking.restore(row.snapshot()) : null);
  }

  count(): number {
    return this.rows.size;
  }

  beforeNextReservation(hook: Hook): void {
    this.beforeReservationHooks.push(hook);
  }
}
