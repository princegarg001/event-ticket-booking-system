import { randomUUID } from 'node:crypto';
import { InvalidValueError } from '../../shared/domain/domain-error';
import { type Money } from '../../shared/domain/money';
import { type EventCode } from './event-code';
import { type TicketCount } from '../../bookings/domain/ticket-count';
import {
  EventAlreadyStartedError,
  InsufficientSeatsError,
  SeatsBelowSoldError,
} from './event.errors';

export interface NewEventProps {
  code: EventCode;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: Date;
  price: Money;
  totalSeats: number;
}

export type EventChanges = Partial<NewEventProps>;

export interface EventProps extends NewEventProps {
  id: string;
  availableSeats: number;
  /** Incremented on every change; persistence uses it for optimistic concurrency control. */
  version: number;
}

/**
 * Aggregate root for an event and its seat inventory. Every time-dependent rule takes `now`
 * as an argument, so the domain stays pure and the tests deterministic.
 */
export class Event {
  private constructor(private props: EventProps) {}

  static create(input: NewEventProps, now: Date): Event {
    assertSeatCount(input.totalSeats, 'Total seats');
    if (input.startsAt.getTime() <= now.getTime()) {
      throw new InvalidValueError('An event must start in the future');
    }
    return new Event({
      ...normalise(input),
      id: randomUUID(),
      availableSeats: input.totalSeats,
      version: 0,
    });
  }

  static restore(props: EventProps): Event {
    return new Event({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get code(): EventCode {
    return this.props.code;
  }
  get name(): string {
    return this.props.name;
  }
  get description(): string {
    return this.props.description;
  }
  get venue(): string {
    return this.props.venue;
  }
  get category(): string {
    return this.props.category;
  }
  get startsAt(): Date {
    return this.props.startsAt;
  }
  get price(): Money {
    return this.props.price;
  }
  get totalSeats(): number {
    return this.props.totalSeats;
  }
  get availableSeats(): number {
    return this.props.availableSeats;
  }
  get version(): number {
    return this.props.version;
  }

  get isSoldOut(): boolean {
    return this.props.availableSeats === 0;
  }

  /**
   * Takes seats for a booking and returns the unit price to freeze on it. Nothing changes
   * when a rule is broken, so a refused booking never leaks seats.
   */
  book(tickets: TicketCount, now: Date): Money {
    if (this.hasStarted(now)) throw new EventAlreadyStartedError();
    if (tickets.value > this.props.availableSeats) {
      throw new InsufficientSeatsError(tickets.value, this.props.availableSeats);
    }
    this.props.availableSeats -= tickets.value;
    return this.props.price;
  }

  /** Returns seats from a cancelled booking. */
  releaseSeats(tickets: TicketCount, now: Date): void {
    if (this.hasStarted(now)) throw new EventAlreadyStartedError();
    this.props.availableSeats = Math.min(
      this.props.totalSeats,
      this.props.availableSeats + tickets.value,
    );
  }

  /** Grows capacity; the new seats are immediately available. */
  addSeats(count: number, now: Date): void {
    if (this.hasStarted(now)) throw new EventAlreadyStartedError();
    assertSeatCount(count, 'Seats to add');
    this.props.totalSeats += count;
    this.props.availableSeats += count;
  }

  /** Seats sold so far — the floor for any capacity change. */
  get soldSeats(): number {
    return this.props.totalSeats - this.props.availableSeats;
  }

  /** Applies an admin edit. Only the given fields change; invariants are re-checked. */
  update(changes: EventChanges, now: Date): void {
    if (changes.startsAt && changes.startsAt.getTime() <= now.getTime()) {
      throw new InvalidValueError('An event must start in the future');
    }
    let { totalSeats, availableSeats } = this.props;
    if (changes.totalSeats !== undefined) {
      assertSeatCount(changes.totalSeats, 'Total seats');
      if (changes.totalSeats < this.soldSeats) throw new SeatsBelowSoldError(this.soldSeats);
      availableSeats = changes.totalSeats - this.soldSeats;
      totalSeats = changes.totalSeats;
    }
    const merged = { ...this.props, ...definedOnly(changes) };
    this.props = { ...merged, ...normalise(merged), totalSeats, availableSeats };
  }

  /** A copy of the state, for persistence adapters. */
  snapshot(): EventProps {
    return { ...this.props };
  }

  hasStarted(now: Date): boolean {
    return this.props.startsAt.getTime() <= now.getTime();
  }
}

function normalise<T extends Pick<NewEventProps, 'name' | 'venue' | 'category' | 'description'>>(
  input: T,
): T {
  return {
    ...input,
    name: requireText(input.name, 'Name'),
    venue: requireText(input.venue, 'Venue'),
    // Stored lower-case so category filters are exact, index-friendly matches.
    category: requireText(input.category, 'Category').toLowerCase(),
    description: input.description.trim(),
  };
}

function definedOnly<T extends object>(changes: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

function requireText(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new InvalidValueError(`${label} must not be blank`);
  return trimmed;
}

function assertSeatCount(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new InvalidValueError(`${label} must be a non-negative whole number`);
  }
}
