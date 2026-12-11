import { anEvent } from '../../events/testing/event-builder';
import { InMemoryEventRepository } from '../../events/testing/in-memory-event.repository';
import { FixedClock } from '../../shared/testing/fixed-clock';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  CancellationWindowClosedError,
  NotBookingOwnerError,
} from '../domain/booking.errors';
import { InMemoryBookingRepository } from '../testing/in-memory-booking.repository';
import { BookTickets } from './book-tickets.use-case';
import { CancelBooking } from './cancel-booking.use-case';

describe('CancelBooking', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  const owner = '11111111-1111-4111-8111-111111111111';
  const stranger = '22222222-2222-4222-8222-222222222222';
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let cancelBooking: CancelBooking;
  let eventId: string;
  let bookingId: string;

  beforeEach(async () => {
    clock.set('2030-01-10T00:00:00Z');
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    cancelBooking = new CancelBooking(events, bookings, clock);
    const event = anEvent({
      totalSeats: 10,
      availableSeats: 10,
      startsAt: new Date('2030-01-20T00:00:00Z'),
    });
    await events.create(event);
    eventId = event.id;
    const { booking } = await new BookTickets(events, bookings, clock).execute({
      userId: owner,
      eventId,
      tickets: 3,
    });
    bookingId = booking.id;
  });

  const seatsLeft = async () => (await events.findById(eventId))!.availableSeats;

  it('cancels the booking and returns its tickets to availability', async () => {
    expect(await seatsLeft()).toBe(7);

    const view = await cancelBooking.execute({ bookingId, userId: owner });

    expect(view).toMatchObject({
      status: 'CANCELLED',
      cancelledAt: '2030-01-10T00:00:00.000Z',
      cancellable: false,
    });
    expect(await seatsLeft()).toBe(10);
  });

  it('only lets the owner cancel', async () => {
    await expect(cancelBooking.execute({ bookingId, userId: stranger })).rejects.toBeInstanceOf(
      NotBookingOwnerError,
    );
    expect(await seatsLeft()).toBe(7);
  });

  it('refuses once the event has started', async () => {
    clock.set('2030-01-20T00:00:00Z');

    await expect(cancelBooking.execute({ bookingId, userId: owner })).rejects.toBeInstanceOf(
      CancellationWindowClosedError,
    );
    expect(await seatsLeft()).toBe(7);
  });

  it('cannot cancel the same booking twice, and returns the seats only once', async () => {
    await cancelBooking.execute({ bookingId, userId: owner });

    await expect(cancelBooking.execute({ bookingId, userId: owner })).rejects.toBeInstanceOf(
      BookingAlreadyCancelledError,
    );
    expect(await seatsLeft()).toBe(10);
  });

  it('reports an unknown booking', async () => {
    await expect(
      cancelBooking.execute({ bookingId: '33333333-3333-4333-8333-333333333333', userId: owner }),
    ).rejects.toBeInstanceOf(BookingNotFoundError);
  });

  it('settles a race between two cancellations of one booking', async () => {
    bookings.beforeNextCancellation(() =>
      cancelBooking.execute({ bookingId, userId: owner }).then(() => undefined),
    );

    await expect(cancelBooking.execute({ bookingId, userId: owner })).rejects.toBeInstanceOf(
      BookingAlreadyCancelledError,
    );
    expect(await seatsLeft()).toBe(10);
  });
});
