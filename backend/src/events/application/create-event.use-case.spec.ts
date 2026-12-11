import { FixedClock } from '../../shared/testing/fixed-clock';
import { EventCodeTakenError } from '../domain/event.errors';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { CreateEvent, type CreateEventCommand } from './create-event.use-case';

describe('CreateEvent', () => {
  const clock = new FixedClock('2030-01-01T10:00:00Z');
  const command: CreateEventCommand = {
    code: 'jazz-2030',
    name: 'Jazz Night',
    description: 'Live quartet',
    venue: 'Blue Note',
    category: 'Music',
    startsAt: new Date('2030-02-01T19:30:00Z'),
    priceCents: 2500,
    totalSeats: 100,
  };
  let events: InMemoryEventRepository;
  let createEvent: CreateEvent;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    createEvent = new CreateEvent(events, clock);
  });

  it('persists a new event with all seats available', async () => {
    const view = await createEvent.execute(command);

    expect(view).toMatchObject({
      code: 'JAZZ-2030',
      category: 'music',
      priceCents: 2500,
      totalSeats: 100,
      availableSeats: 100,
    });
    expect(await events.findById(view.id)).not.toBeNull();
  });

  it('rejects a code that is already used, ignoring case', async () => {
    await createEvent.execute(command);

    await expect(createEvent.execute({ ...command, code: 'JAZZ-2030' })).rejects.toBeInstanceOf(
      EventCodeTakenError,
    );
  });
});
