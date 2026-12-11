import { FixedClock } from '../../shared/testing/fixed-clock';
import { anEvent } from '../testing/event-builder';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { ListEvents } from './list-events.use-case';

describe('ListEvents', () => {
  it('returns upcoming events only, soonest first, one page at a time', async () => {
    const clock = new FixedClock('2030-01-10T00:00:00Z');
    const events = new InMemoryEventRepository();
    for (const [name, startsAt] of [
      ['past', '2030-01-01T00:00:00Z'],
      ['third', '2030-03-01T00:00:00Z'],
      ['first', '2030-01-11T00:00:00Z'],
      ['second', '2030-02-01T00:00:00Z'],
    ] as const) {
      await events.create(anEvent({ name, startsAt: new Date(startsAt) }));
    }

    const page = await new ListEvents(events, clock).execute({ limit: 2, offset: 0 });

    expect(page.items.map((e) => e.name)).toEqual(['first', 'second']);
    expect(page).toMatchObject({ total: 3, limit: 2, offset: 0 });
  });
});
