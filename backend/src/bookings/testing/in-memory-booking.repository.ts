import { type InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { type Page, type PageRequest } from '../../shared/application/page';
import { type BookingRepository, type BookingWithEvent } from '../application/booking.repository';
import { summariseEvent } from '../application/booking.view';
import { Booking, type BookingStatus } from '../domain/booking';
import {
  BookingCancellationConflictError,
  DuplicateIdempotencyKeyError,
  SeatReservationConflictError,
} from '../domain/booking.errors';

type Hook = () => Promise<void>;

/** Shares state with the in-memory event store, so seat reservation is atomic like SQL. */
export class InMemoryBookingRepository implements BookingRepository {
  private readonly rows = new Map<string, Booking>();
  private beforeReservationHooks: Hook[] = [];
  private beforeCancellationHooks: Hook[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async placeWithSeatReservation(booking: Booking): Promise<void> {
    await this.beforeReservationHooks.shift()?.();
    const key = booking.idempotencyKey;
    if (key && this.findByKey(booking.userId, key)) throw new DuplicateIdempotencyKeyError();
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

  async cancelWithSeatRelease(booking: Booking): Promise<void> {
    await this.beforeCancellationHooks.shift()?.();
    const stored = this.rows.get(booking.id);
    if (!stored || stored.status !== 'CONFIRMED') throw new BookingCancellationConflictError();
    this.events.mutate(booking.eventId, (event) => {
      try {
        event!.releaseSeats(booking.tickets, booking.cancelledAt!);
      } catch {
        throw new BookingCancellationConflictError();
      }
    });
    this.rows.set(booking.id, Booking.restore(booking.snapshot()));
  }

  findById(id: string): Promise<Booking | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row ? Booking.restore(row.snapshot()) : null);
  }

  findByIdempotencyKey(userId: string, key: string): Promise<Booking | null> {
    const row = this.findByKey(userId, key);
    return Promise.resolve(row ? Booking.restore(row.snapshot()) : null);
  }

  private findByKey(userId: string, key: string): Booking | undefined {
    return [...this.rows.values()].find((b) => b.userId === userId && b.idempotencyKey === key);
  }

  async listForUser(
    userId: string,
    page: PageRequest,
    status?: BookingStatus,
  ): Promise<Page<BookingWithEvent>> {
    const mine = [...this.rows.values()]
      .filter((b) => b.userId === userId && (status === undefined || b.status === status))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));
    const items: BookingWithEvent[] = [];
    for (const booking of mine.slice(page.offset, page.offset + page.limit)) {
      const event = (await this.events.findById(booking.eventId))!;
      items.push({ booking: Booking.restore(booking.snapshot()), event: summariseEvent(event) });
    }
    return { items, total: mine.length, ...page };
  }

  count(): number {
    return this.rows.size;
  }

  beforeNextCancellation(hook: Hook): void {
    this.beforeCancellationHooks.push(hook);
  }

  beforeNextReservation(hook: Hook): void {
    this.beforeReservationHooks.push(hook);
  }
}
