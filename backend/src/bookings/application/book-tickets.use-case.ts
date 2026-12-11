import { type EventRepository } from '../../events/application/event.repository';
import { EventNotFoundError } from '../../events/domain/event.errors';
import { type Clock } from '../../shared/application/clock';
import { retryOnConflict } from '../../shared/application/retry-on-conflict';
import { Booking } from '../domain/booking';
import { DuplicateIdempotencyKeyError, IdempotencyKeyReusedError } from '../domain/booking.errors';
import { TicketCount } from '../domain/ticket-count';
import { type BookingRepository } from './booking.repository';
import { summariseEvent, toBookingView, type BookingView } from './booking.view';

export interface BookTicketsCommand {
  userId: string;
  eventId: string;
  tickets: number;
  /** Client-chosen key making the request safe to retry (e.g. after a timeout). */
  idempotencyKey?: string;
}

export interface BookTicketsResult {
  booking: BookingView;
  /** True when an earlier request with the same idempotency key already made this booking. */
  replayed: boolean;
}

/** Retries are cheap (one read + one conditional write), so allow a few under contention. */
const MAX_ATTEMPTS = 5;

export class BookTickets {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async execute(command: BookTicketsCommand): Promise<BookTicketsResult> {
    const tickets = TicketCount.of(command.tickets);
    const key = command.idempotencyKey;

    const earlier = key ? await this.bookings.findByIdempotencyKey(command.userId, key) : null;
    if (earlier) return this.replay(earlier, command);

    try {
      return await retryOnConflict(() => this.place(command, tickets), MAX_ATTEMPTS);
    } catch (error) {
      // A simultaneous request with the same key won the race: answer with its booking.
      if (error instanceof DuplicateIdempotencyKeyError && key) {
        const winner = await this.bookings.findByIdempotencyKey(command.userId, key);
        if (winner) return this.replay(winner, command);
      }
      throw error;
    }
  }

  private async place(
    command: BookTicketsCommand,
    tickets: TicketCount,
  ): Promise<BookTicketsResult> {
    const event = await this.events.findById(command.eventId);
    if (!event) throw new EventNotFoundError();

    const now = this.clock.now();
    // Domain rules first, for precise errors; the atomic write re-checks them in the database.
    const booking = Booking.place({
      userId: command.userId,
      event,
      tickets,
      now,
      idempotencyKey: command.idempotencyKey,
    });
    await this.bookings.placeWithSeatReservation(booking);
    return { booking: toBookingView(booking, summariseEvent(event), now), replayed: false };
  }

  private async replay(existing: Booking, command: BookTicketsCommand): Promise<BookTicketsResult> {
    if (existing.eventId !== command.eventId || existing.tickets.value !== command.tickets) {
      throw new IdempotencyKeyReusedError();
    }
    const event = await this.events.findById(existing.eventId);
    if (!event) throw new EventNotFoundError();
    return {
      booking: toBookingView(existing, summariseEvent(event), this.clock.now()),
      replayed: true,
    };
  }
}
