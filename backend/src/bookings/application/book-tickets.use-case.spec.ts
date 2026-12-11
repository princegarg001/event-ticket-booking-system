import { UpdateEvent } from '../../events/application/update-event.use-case';
import {
  EventAlreadyStartedError,
  EventNotFoundError,
  InsufficientSeatsError,
} from '../../events/domain/event.errors';
import { anEvent } from '../../events/testing/event-builder';
import { InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { Money } from '../../shared/domain/money';
import { FixedClock } from '../../shared/testing/fixed-clock';
import { InMemoryBookingRepository } from '../testing/in-memory-booking.repository';
import { BookTickets } from './book-tickets.use-case';

describe('BookTickets', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  const userId = '11111111-1111-4111-8111-111111111111';
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let bookTickets: BookTickets;

  const seedEvent = async (overrides: Parameters<typeof anEvent>[0] = {}) => {
    const event = anEvent({
      price: Money.ofCents(2500),
      totalSeats: 10,
      availableSeats: 10,
      ...overrides,
    });
    await events.create(event);
    return event;
  };

  beforeEach(() => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    bookTickets = new BookTickets(events, bookings, clock);
  });

  it('stores the user, event, tickets, frozen price, total and a CONFIRMED status', async () => {
    const event = await seedEvent();

    const { booking: view } = await bookTickets.execute({ userId, eventId: event.id, tickets: 3 });

    expect(view).toMatchObject({
      eventId: event.id,
      tickets: 3,
      unitPriceCents: 2500,
      totalCents: 7500,
      status: 'CONFIRMED',
      cancellable: true,
      event: { name: event.name, code: event.code.value },
    });
    const stored = await bookings.findById(view.id);
    expect(stored).toMatchObject({ userId, eventId: event.id, status: 'CONFIRMED' });
    expect((await events.findById(event.id))!.availableSeats).toBe(7);
  });

  it('reports an unknown event', async () => {
    await expect(
      bookTickets.execute({ userId, eventId: anEvent().id, tickets: 1 }),
    ).rejects.toBeInstanceOf(EventNotFoundError);
  });

  it('refuses more tickets than are left, storing nothing and keeping the seats', async () => {
    const event = await seedEvent({ availableSeats: 2 });

    await expect(
      bookTickets.execute({ userId, eventId: event.id, tickets: 3 }),
    ).rejects.toBeInstanceOf(InsufficientSeatsError);
    expect(bookings.count()).toBe(0);
    expect((await events.findById(event.id))!.availableSeats).toBe(2);
  });

  it('refuses an event that has already started', async () => {
    const event = await seedEvent({ startsAt: new Date('2030-01-09T00:00:00Z') });

    await expect(
      bookTickets.execute({ userId, eventId: event.id, tickets: 1 }),
    ).rejects.toBeInstanceOf(EventAlreadyStartedError);
  });

  it('rejects a non-positive or fractional ticket count', async () => {
    const event = await seedEvent();
    for (const tickets of [0, -2, 1.5]) {
      await expect(bookTickets.execute({ userId, eventId: event.id, tickets })).rejects.toThrow(
        /whole number/,
      );
    }
  });

  it('keeps the original total when the event price changes later', async () => {
    const event = await seedEvent();
    const { booking } = await bookTickets.execute({ userId, eventId: event.id, tickets: 2 });

    await new UpdateEvent(events, clock).execute(event.id, { priceCents: 9900 });

    expect(await bookings.findById(booking.id)).toMatchObject({
      unitPrice: Money.ofCents(2500),
      total: Money.ofCents(5000),
    });
  });

  it('re-quotes when the price changes between reading the event and taking the seats', async () => {
    const event = await seedEvent();
    bookings.beforeNextReservation(() =>
      new UpdateEvent(events, clock).execute(event.id, { priceCents: 3000 }).then(() => undefined),
    );

    const { booking: view } = await bookTickets.execute({ userId, eventId: event.id, tickets: 2 });

    expect(view).toMatchObject({ unitPriceCents: 3000, totalCents: 6000 });
  });
});
