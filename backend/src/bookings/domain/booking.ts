import { randomUUID } from 'node:crypto';
import { type Event } from '../../events/domain/event';
import { type Money } from '../../shared/domain/money';
import {
  BookingAlreadyCancelledError,
  CancellationWindowClosedError,
  NotBookingOwnerError,
} from './booking.errors';
import { type TicketCount } from './ticket-count';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingProps {
  id: string;
  userId: string;
  eventId: string;
  tickets: TicketCount;
  /** Frozen at purchase time: later event price changes never touch it. */
  unitPrice: Money;
  total: Money;
  status: BookingStatus;
  createdAt: Date;
  cancelledAt: Date | null;
  idempotencyKey: string | null;
}

export class Booking {
  private constructor(private props: BookingProps) {}

  /**
   * Books seats on the event (enforcing its rules) and records the price quoted for them.
   * The event is mutated in memory; persistence must apply both atomically.
   */
  static place(input: {
    userId: string;
    event: Event;
    tickets: TicketCount;
    now: Date;
    idempotencyKey?: string | null;
  }): Booking {
    const unitPrice = input.event.book(input.tickets, input.now);
    return new Booking({
      id: randomUUID(),
      userId: input.userId,
      eventId: input.event.id,
      tickets: input.tickets,
      unitPrice,
      total: unitPrice.times(input.tickets.value),
      status: 'CONFIRMED',
      createdAt: input.now,
      cancelledAt: null,
      idempotencyKey: input.idempotencyKey ?? null,
    });
  }

  static restore(props: BookingProps): Booking {
    return new Booking({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get userId(): string {
    return this.props.userId;
  }
  get eventId(): string {
    return this.props.eventId;
  }
  get tickets(): TicketCount {
    return this.props.tickets;
  }
  get unitPrice(): Money {
    return this.props.unitPrice;
  }
  get total(): Money {
    return this.props.total;
  }
  get status(): BookingStatus {
    return this.props.status;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get cancelledAt(): Date | null {
    return this.props.cancelledAt;
  }
  get idempotencyKey(): string | null {
    return this.props.idempotencyKey;
  }

  /**
   * Cancels on behalf of `requesterId`. Order matters: ownership first (do not reveal state
   * to strangers), then the one-way status transition, then the time window.
   */
  cancel(requesterId: string, eventStartsAt: Date, now: Date): void {
    if (requesterId !== this.props.userId) throw new NotBookingOwnerError();
    if (this.props.status === 'CANCELLED') throw new BookingAlreadyCancelledError();
    if (eventStartsAt.getTime() <= now.getTime()) throw new CancellationWindowClosedError();
    this.props.status = 'CANCELLED';
    this.props.cancelledAt = now;
  }

  snapshot(): BookingProps {
    return { ...this.props };
  }
}
