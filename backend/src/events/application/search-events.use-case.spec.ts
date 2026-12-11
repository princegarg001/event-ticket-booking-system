import { InvalidValueError } from '../../shared/domain/domain-error';
import { FixedClock } from '../../shared/testing/fixed-clock';
import { anEvent } from '../testing/event-builder';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { SearchEvents } from './search-events.use-case';

describe('SearchEvents', () => {
  const clock = new FixedClock('2030-01-10T00:00:00Z');
  const page = { limit: 20, offset: 0 };
  let events: InMemoryEventRepository;
  let searchEvents: SearchEvents;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    searchEvents = new SearchEvents(events, clock);
    await events.create(
      anEvent({ name: 'Jazz Night', startsAt: new Date('2030-01-15T00:00:00Z') }),
    );
    await events.create(anEvent({ name: 'Old Jazz', startsAt: new Date('2030-01-05T00:00:00Z') }));
  });

  it('always limits results to upcoming events, whatever the caller asks for', async () => {
    const result = await searchEvents.execute(
      { name: 'jazz', from: new Date('2029-01-01T00:00:00Z') },
      page,
    );
    expect(result.items.map((e) => e.name)).toEqual(['Jazz Night']);
  });

  it('ignores blank text filters', async () => {
    const result = await searchEvents.execute({ name: '   ', venue: '' }, page);
    expect(result.total).toBe(1);
  });

  it('rejects an inverted date range', async () => {
    await expect(
      searchEvents.execute(
        { from: new Date('2030-02-01T00:00:00Z'), to: new Date('2030-01-20T00:00:00Z') },
        page,
      ),
    ).rejects.toBeInstanceOf(InvalidValueError);
  });

  it('rejects an inverted price range', async () => {
    await expect(
      searchEvents.execute({ minPriceCents: 5000, maxPriceCents: 1000 }, page),
    ).rejects.toBeInstanceOf(InvalidValueError);
  });
});
