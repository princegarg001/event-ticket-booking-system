import { anEvent } from '../../events/testing/event-builder';
import { InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { FixedClock } from '../../shared/testing/fixed-clock';
import { InMemoryBookingRepository } from '../testing/in-memory-booking.repository';
import { BookTickets } from './book-tickets.use-case';
import { CancelBooking } from './cancel-booking.use-case';
import { ListMyBookings } from './list-my-bookings.use-case';

describe('ListMyBookings', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  const me = '11111111-1111-4111-8111-111111111111';
  const someoneElse = '22222222-2222-4222-8222-222222222222';
  let bookings: InMemoryBookingRepository;
  let listMyBookings: ListMyBookings;

  beforeEach(async () => {
    const events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    listMyBookings = new ListMyBookings(bookings, clock);
    const book = new BookTickets(events, bookings, clock);
    const event = anEvent({ name: 'Jazz Night', totalSeats: 50, availableSeats: 50 });
    await events.create(event);

    for (const [userId, at] of [
      [me, '2030-01-01T10:00:00Z'],
      [someoneElse, '2030-01-02T10:00:00Z'],
      [me, '2030-01-03T10:00:00Z'],
      [me, '2030-01-04T10:00:00Z'],
    ] as const) {
      clock.set(at);
      await book.execute({ userId, eventId: event.id, tickets: 1 });
    }
    clock.set('2030-01-05T10:00:00Z');
    const [newest] = (await listMyBookings.execute(me, { limit: 1, offset: 0 })).items;
    await new CancelBooking(events, bookings, clock).execute({ bookingId: newest.id, userId: me });
  });

  it("returns only the caller's bookings, newest first, with event details", async () => {
    const page = await listMyBookings.execute(me, { limit: 10, offset: 0 });

    expect(page.total).toBe(3);
    expect(page.items.map((b) => b.createdAt)).toEqual([
      '2030-01-04T10:00:00.000Z',
      '2030-01-03T10:00:00.000Z',
      '2030-01-01T10:00:00.000Z',
    ]);
    expect(page.items[0]).toMatchObject({ status: 'CANCELLED', event: { name: 'Jazz Night' } });
  });

  it('filters by status', async () => {
    const page = await listMyBookings.execute(me, { limit: 10, offset: 0 }, 'CONFIRMED');

    expect(page.total).toBe(2);
    expect(page.items.every((b) => b.status === 'CONFIRMED' && b.cancellable)).toBe(true);
  });
});
