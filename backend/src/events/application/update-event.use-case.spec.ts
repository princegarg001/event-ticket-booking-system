import { Event } from '../domain/event';
import { FixedClock } from '../../shared/testing/fixed-clock';
import {
  EventCodeTakenError,
  EventConcurrentlyModifiedError,
  EventNotFoundError,
  SeatsBelowSoldError,
} from '../domain/event.errors';
import { anEvent } from '../testing/event-builder';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { UpdateEvent } from './update-event.use-case';

describe('UpdateEvent', () => {
  const clock = new FixedClock('2030-01-01T10:00:00Z');
  let events: InMemoryEventRepository;
  let updateEvent: UpdateEvent;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    updateEvent = new UpdateEvent(events, clock);
  });

  it('changes only the given fields and bumps the version', async () => {
    const event = anEvent({ code: 'JAZZ-1' });
    await events.create(event);

    const view = await updateEvent.execute(event.id, { name: 'Late Jazz', priceCents: 3000 });

    expect(view).toMatchObject({ name: 'Late Jazz', priceCents: 3000, venue: 'Blue Note' });
    expect((await events.findById(event.id))!.version).toBe(1);
  });

  it('rejects a code already used by another event', async () => {
    const [jazz, rock] = [anEvent({ code: 'JAZZ-1' }), anEvent({ code: 'ROCK-1' })];
    await events.create(jazz);
    await events.create(rock);

    await expect(updateEvent.execute(rock.id, { code: 'jazz-1' })).rejects.toBeInstanceOf(
      EventCodeTakenError,
    );
  });

  it('allows an event to keep its own code', async () => {
    const jazz = anEvent({ code: 'JAZZ-1' });
    await events.create(jazz);

    await expect(updateEvent.execute(jazz.id, { code: 'JAZZ-1' })).resolves.toMatchObject({
      code: 'JAZZ-1',
    });
  });

  it('recomputes availability when capacity changes, keeping sold seats', async () => {
    const event = anEvent({ totalSeats: 100, availableSeats: 60 }); // 40 sold
    await events.create(event);

    const view = await updateEvent.execute(event.id, { totalSeats: 50 });

    expect(view).toMatchObject({ totalSeats: 50, availableSeats: 10 });
  });

  it('refuses to shrink capacity below the seats already sold', async () => {
    const event = anEvent({ totalSeats: 100, availableSeats: 60 }); // 40 sold
    await events.create(event);

    await expect(updateEvent.execute(event.id, { totalSeats: 39 })).rejects.toBeInstanceOf(
      SeatsBelowSoldError,
    );
  });

  it('rejects moving the event into the past', async () => {
    const event = anEvent();
    await events.create(event);

    await expect(
      updateEvent.execute(event.id, { startsAt: new Date('2029-01-01T00:00:00Z') }),
    ).rejects.toThrow(/future/);
  });

  it('reports an unknown event', async () => {
    await expect(updateEvent.execute(anEvent().id, { name: 'x' })).rejects.toBeInstanceOf(
      EventNotFoundError,
    );
  });

  it('re-reads and re-applies the change when another write wins the race', async () => {
    const event = anEvent({ totalSeats: 100, availableSeats: 100 });
    await events.create(event);
    // A booking for 30 seats lands between our read and our write, exactly once.
    events.beforeNextUpdate(async () => {
      const current = (await events.findById(event.id))!;
      await events.forceSave(Event.restore({ ...current.snapshot(), availableSeats: 70 }));
    });

    const view = await updateEvent.execute(event.id, { totalSeats: 120 });

    expect(view).toMatchObject({ totalSeats: 120, availableSeats: 90 });
  });

  it('gives up with a conflict after repeated races', async () => {
    const event = anEvent();
    await events.create(event);
    events.alwaysConflictOnUpdate();

    await expect(updateEvent.execute(event.id, { name: 'x' })).rejects.toBeInstanceOf(
      EventConcurrentlyModifiedError,
    );
  });
});
