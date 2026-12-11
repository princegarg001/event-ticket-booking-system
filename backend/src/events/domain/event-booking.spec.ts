import { TicketCount } from '../../bookings/domain/ticket-count';
import { anEvent } from '../testing/event-builder';
import { EventAlreadyStartedError, InsufficientSeatsError } from './event.errors';

describe('Event.book', () => {
  const now = new Date('2030-01-10T00:00:00Z');
  const upcoming = () =>
    anEvent({ totalSeats: 10, availableSeats: 3, startsAt: new Date('2030-01-20T00:00:00Z') });

  it('takes the seats and quotes the current unit price', () => {
    const event = upcoming();

    const unitPrice = event.book(TicketCount.of(2), now);

    expect(event.availableSeats).toBe(1);
    expect(unitPrice.cents).toBe(event.price.cents);
  });

  it('can sell exactly the last seats, leaving the event sold out', () => {
    const event = upcoming();

    event.book(TicketCount.of(3), now);

    expect(event.availableSeats).toBe(0);
    expect(event.isSoldOut).toBe(true);
  });

  it('rejects more tickets than are available and leaves the seats untouched', () => {
    const event = upcoming();

    expect(() => event.book(TicketCount.of(4), now)).toThrow(InsufficientSeatsError);
    expect(event.availableSeats).toBe(3);
  });

  it('says how many seats are left when it refuses', () => {
    expect(() => upcoming().book(TicketCount.of(4), now)).toThrow(/only 3 seats? left/i);
  });

  it('rejects booking an event that has already started', () => {
    const event = anEvent({ startsAt: new Date('2030-01-09T23:59:59Z') });

    expect(() => event.book(TicketCount.of(1), now)).toThrow(EventAlreadyStartedError);
    expect(event.availableSeats).toBe(event.totalSeats);
  });

  it('treats the exact start instant as started', () => {
    const event = anEvent({ startsAt: now });
    expect(() => event.book(TicketCount.of(1), now)).toThrow(EventAlreadyStartedError);
  });
});
