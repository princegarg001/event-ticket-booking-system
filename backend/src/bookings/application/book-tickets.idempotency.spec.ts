import { anEvent } from '../../events/testing/event-builder';
import { InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { FixedClock } from '../../shared/testing/fixed-clock';
import { Booking } from '../domain/booking';
import { IdempotencyKeyReusedError } from '../domain/booking.errors';
import { TicketCount } from '../domain/ticket-count';
import { InMemoryBookingRepository } from '../testing/in-memory-booking.repository';
import { BookTickets } from './book-tickets.use-case';

describe('BookTickets with an idempotency key', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  const alice = '11111111-1111-4111-8111-111111111111';
  const bob = '22222222-2222-4222-8222-222222222222';
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let bookTickets: BookTickets;
  let eventId: string;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    bookTickets = new BookTickets(events, bookings, clock);
    const event = anEvent({ totalSeats: 10, availableSeats: 10 });
    await events.create(event);
    eventId = event.id;
  });

  const seatsLeft = async () => (await events.findById(eventId))!.availableSeats;

  it('replays the original booking for a retried request instead of booking twice', async () => {
    const command = { userId: alice, eventId, tickets: 2, idempotencyKey: 'checkout-42' };

    const first = await bookTickets.execute(command);
    const retry = await bookTickets.execute(command);

    expect(first.replayed).toBe(false);
    expect(retry).toEqual({ booking: first.booking, replayed: true });
    expect(await seatsLeft()).toBe(8);
    expect(bookings.count()).toBe(1);
  });

  it('rejects a reused key carrying a different request', async () => {
    await bookTickets.execute({ userId: alice, eventId, tickets: 2, idempotencyKey: 'k1' });

    await expect(
      bookTickets.execute({ userId: alice, eventId, tickets: 3, idempotencyKey: 'k1' }),
    ).rejects.toBeInstanceOf(IdempotencyKeyReusedError);
  });

  it('scopes keys to the user', async () => {
    await bookTickets.execute({ userId: alice, eventId, tickets: 1, idempotencyKey: 'same' });
    const other = await bookTickets.execute({
      userId: bob,
      eventId,
      tickets: 1,
      idempotencyKey: 'same',
    });

    expect(other.replayed).toBe(false);
    expect(await seatsLeft()).toBe(8);
  });

  it('resolves two simultaneous requests with one key to a single booking', async () => {
    // The twin request commits after our pre-check but before our insert.
    bookings.beforeNextReservation(async () => {
      const event = (await events.findById(eventId))!;
      const twin = Booking.place({
        userId: alice,
        event,
        tickets: TicketCount.of(2),
        now: clock.now(),
        idempotencyKey: 'race',
      });
      await bookings.placeWithSeatReservation(twin);
    });

    const result = await bookTickets.execute({
      userId: alice,
      eventId,
      tickets: 2,
      idempotencyKey: 'race',
    });

    expect(result.replayed).toBe(true);
    expect(bookings.count()).toBe(1);
    expect(await seatsLeft()).toBe(8);
  });

  it('books normally without a key', async () => {
    const result = await bookTickets.execute({ userId: alice, eventId, tickets: 1 });
    expect(result.replayed).toBe(false);
  });
});
