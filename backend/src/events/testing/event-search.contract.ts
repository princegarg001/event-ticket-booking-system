import { Money } from '../../shared/domain/money';
import { type EventSearchCriteria } from '../application/event-search-criteria';
import { type EventRepository } from '../application/event.repository';
import { anEvent } from './event-builder';

/**
 * One behavioural spec for EventRepository.search, run against every adapter (in-memory in
 * the unit suite, PostgreSQL in the integration suite) so the fake can never drift from SQL.
 */
export function describeEventSearchContract(
  adapterName: string,
  setup: () => Promise<EventRepository>,
): void {
  describe(`EventRepository.search contract — ${adapterName}`, () => {
    const now = new Date('2030-01-10T00:00:00Z');
    let repo: EventRepository;

    const fixtures = {
      jazzNight: {
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'music',
        startsAt: '2030-01-15T20:00:00Z',
        price: 2500,
      },
      comedy: {
        name: 'Stand-up Comedy',
        venue: 'Blue Lagoon Club',
        category: 'comedy',
        startsAt: '2030-01-20T20:00:00Z',
        price: 1500,
      },
      rock: {
        name: 'Rock Festival',
        venue: 'Main Arena',
        category: 'music',
        startsAt: '2030-02-01T12:00:00Z',
        price: 8000,
      },
      brunch: {
        name: 'Jazz Brunch',
        venue: 'Riverside',
        category: 'food',
        startsAt: '2030-03-01T11:00:00Z',
        price: 4000,
      },
      pastJazz: {
        name: 'Old Jazz',
        venue: 'Blue Note',
        category: 'music',
        startsAt: '2030-01-01T20:00:00Z',
        price: 2000,
      },
    };

    beforeEach(async () => {
      repo = await setup();
      for (const f of Object.values(fixtures)) {
        const { price, startsAt, ...rest } = f;
        await repo.create(
          anEvent({ ...rest, startsAt: new Date(startsAt), price: Money.ofCents(price) }),
        );
      }
    });

    const names = async (criteria: Omit<EventSearchCriteria, 'startsAfter'>) => {
      const page = await repo.search({ startsAfter: now, ...criteria }, { limit: 50, offset: 0 });
      expect(page.total).toBe(page.items.length);
      return page.items.map((e) => e.name);
    };

    it('never returns events that have already started', async () => {
      expect(await names({})).toEqual([
        'Jazz Night',
        'Stand-up Comedy',
        'Rock Festival',
        'Jazz Brunch',
      ]);
    });

    it('matches part of the name, ignoring case', async () => {
      expect(await names({ name: 'JAZZ' })).toEqual(['Jazz Night', 'Jazz Brunch']);
    });

    it('matches part of the venue, ignoring case', async () => {
      expect(await names({ venue: 'blue' })).toEqual(['Jazz Night', 'Stand-up Comedy']);
    });

    it('matches the category exactly, ignoring case', async () => {
      expect(await names({ category: 'Music' })).toEqual(['Jazz Night', 'Rock Festival']);
      expect(await names({ category: 'mus' })).toEqual([]);
    });

    it('filters by an inclusive date range', async () => {
      expect(
        await names({
          from: new Date('2030-01-16T00:00:00Z'),
          to: new Date('2030-02-01T12:00:00Z'),
        }),
      ).toEqual(['Stand-up Comedy', 'Rock Festival']);
    });

    it('filters by an inclusive price range, and by either bound alone', async () => {
      expect(await names({ minPriceCents: 2500, maxPriceCents: 4000 })).toEqual([
        'Jazz Night',
        'Jazz Brunch',
      ]);
      expect(await names({ minPriceCents: 5000 })).toEqual(['Rock Festival']);
      expect(await names({ maxPriceCents: 1500 })).toEqual(['Stand-up Comedy']);
    });

    it('combines every filter with AND', async () => {
      expect(await names({ name: 'jazz', category: 'music', maxPriceCents: 3000 })).toEqual([
        'Jazz Night',
      ]);
    });

    it('returns an empty page when nothing matches', async () => {
      const page = await repo.search({ startsAfter: now, name: 'opera' }, { limit: 10, offset: 0 });
      expect(page).toEqual({ items: [], total: 0, limit: 10, offset: 0 });
    });

    it('treats LIKE wildcards in the query as literal characters', async () => {
      expect(await names({ name: '%' })).toEqual([]);
      expect(await names({ venue: '_' })).toEqual([]);
      expect(await names({ name: '\\' })).toEqual([]);
    });
  });
}
