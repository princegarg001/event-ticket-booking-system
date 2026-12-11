import { InvalidValueError } from '../../shared/domain/domain-error';
import { FixedClock } from '../../shared/testing/fixed-clock';
import { EventAlreadyStartedError, EventNotFoundError } from '../domain/event.errors';
import { anEvent } from '../testing/event-builder';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { AddSeats } from './add-seats.use-case';

describe('AddSeats', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  let events: InMemoryEventRepository;
  let addSeats: AddSeats;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    addSeats = new AddSeats(events, clock);
  });

  it('increases capacity and availability by the same amount', async () => {
    const event = anEvent({ totalSeats: 10, availableSeats: 0 });
    await events.create(event);

    const view = await addSeats.execute(event.id, 5);

    expect(view).toMatchObject({ totalSeats: 15, availableSeats: 5, soldOut: false });
  });

  it.each([0, -3, 2.5])('rejects adding %p seats', async (count) => {
    const event = anEvent();
    await events.create(event);
    await expect(addSeats.execute(event.id, count)).rejects.toBeInstanceOf(InvalidValueError);
  });

  it('refuses once the event has started', async () => {
    const event = anEvent({ startsAt: new Date('2030-01-01T00:00:00Z') });
    await events.create(event);
    await expect(addSeats.execute(event.id, 5)).rejects.toBeInstanceOf(EventAlreadyStartedError);
  });

  it('reports an unknown event', async () => {
    await expect(addSeats.execute(anEvent().id, 5)).rejects.toBeInstanceOf(EventNotFoundError);
  });
});
