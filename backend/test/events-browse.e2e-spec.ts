import { signUp } from './support/auth-helpers';
import { daysFromNow, eventPayload } from './support/event-fixtures';
import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

describe('Browsing events (HTTP + PostgreSQL)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t?.app.close()); // t is unset when setup failed

  /** Creates events through the API, then back-dates any `pastDays` entries directly in SQL. */
  async function seed(specs: Array<Record<string, unknown> & { pastDays?: number }>) {
    const admin = await signUp(t, 'ADMIN');
    const created: Array<{ id: string; name: string }> = [];
    for (const { pastDays, ...override } of specs) {
      const res = await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload(override))
        .expect(201);
      if (pastDays !== undefined) {
        await t.prisma.event.update({
          where: { id: res.body.id },
          data: { startsAt: new Date(daysFromNow(-pastDays)) },
        });
      }
      created.push(res.body);
    }
    return created;
  }

  beforeEach(() => resetDatabase(t.prisma));

  describe('GET /events', () => {
    it('is public and lists only upcoming events, soonest first', async () => {
      await seed([
        { name: 'Later', startsAt: daysFromNow(20) },
        { name: 'Finished', pastDays: 2 },
        { name: 'Sooner', startsAt: daysFromNow(3) },
      ]);

      const res = await t.http().get('/events').expect(200);

      expect(res.body.items.map((e: { name: string }) => e.name)).toEqual(['Sooner', 'Later']);
      expect(res.body).toMatchObject({ total: 2, limit: 20, offset: 0 });
    });

    it('paginates with limit and offset', async () => {
      await seed([1, 2, 3, 4, 5].map((d) => ({ name: `Day ${d}`, startsAt: daysFromNow(d) })));

      const res = await t.http().get('/events?limit=2&offset=2').expect(200);

      expect(res.body.items.map((e: { name: string }) => e.name)).toEqual(['Day 3', 'Day 4']);
      expect(res.body.total).toBe(5);
    });

    it('rejects an oversized page', async () => {
      await t.http().get('/events?limit=1000').expect(400);
    });
  });

  describe('GET /events/:id', () => {
    it('is public and returns one event', async () => {
      const [event] = await seed([{ name: 'Solo' }]);

      const res = await t.http().get(`/events/${event.id}`).expect(200);

      expect(res.body).toMatchObject({ id: event.id, name: 'Solo' });
    });

    it('returns 404 for an unknown id', async () => {
      await t.http().get('/events/6f1c1f43-1b44-4f3e-9a55-111111111111').expect(404);
    });
  });
});

describe('Searching events over HTTP', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
    await resetDatabase(t.prisma);
    const admin = await signUp(t, 'ADMIN');
    for (const override of [
      {
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'Music',
        priceCents: 2500,
        startsAt: daysFromNow(5),
      },
      {
        name: 'Rock Festival',
        venue: 'Main Arena',
        category: 'Music',
        priceCents: 8000,
        startsAt: daysFromNow(10),
      },
      {
        name: 'Comedy Hour',
        venue: 'Blue Lagoon',
        category: 'Comedy',
        priceCents: 1500,
        startsAt: daysFromNow(15),
      },
    ]) {
      await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload(override))
        .expect(201);
    }
  });
  afterAll(() => t?.app.close()); // t is unset when setup failed

  const search = async (query: string) =>
    (
      (await t.http().get(`/events?${query}`).expect(200)).body.items as Array<{ name: string }>
    ).map((e) => e.name);

  it('combines query-string filters', async () => {
    expect(await search('category=music&maxPriceCents=3000')).toEqual(['Jazz Night']);
    expect(await search('venue=blue')).toEqual(['Jazz Night', 'Comedy Hour']);
    expect(await search(`from=${encodeURIComponent(daysFromNow(8))}`)).toEqual([
      'Rock Festival',
      'Comedy Hour',
    ]);
  });

  it('returns 400 for malformed or inverted filters', async () => {
    await t.http().get('/events?from=yesterday').expect(400);
    await t.http().get('/events?minPriceCents=-5').expect(400);
    await t.http().get('/events?minPriceCents=500&maxPriceCents=100').expect(400);
  });
});
