import { type Session, signUp } from './support/auth-helpers';
import { daysFromNow, eventPayload } from './support/event-fixtures';
import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

describe('Events admin (HTTP + PostgreSQL)', () => {
  let t: TestApp;
  let admin: Session;
  let user: Session;

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
    [admin, user] = await Promise.all([signUp(t, 'ADMIN'), signUp(t, 'USER')]);
  });
  afterAll(() => t.app.close());

  describe('POST /events', () => {
    it('requires authentication', async () => {
      await t.http().post('/events').send(eventPayload()).expect(401);
    });

    it('is forbidden to regular users', async () => {
      await t
        .http()
        .post('/events')
        .set('Authorization', user.authorization)
        .send(eventPayload())
        .expect(403);
      expect(await t.prisma.event.count()).toBe(0);
    });

    it('lets an admin create an event with every seat available', async () => {
      const payload = eventPayload({ code: 'jazz-2030' });

      const res = await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(payload)
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        code: 'JAZZ-2030',
        name: payload.name,
        description: payload.description,
        venue: payload.venue,
        category: 'music',
        startsAt: payload.startsAt,
        priceCents: 2500,
        totalSeats: 100,
        availableSeats: 100,
        soldOut: false,
      });
    });

    it('returns 409 for a duplicate code', async () => {
      const payload = eventPayload();
      const create = () =>
        t.http().post('/events').set('Authorization', admin.authorization).send(payload);

      await create().expect(201);
      const res = await create().expect(409);
      expect(res.body.code).toBe('EVENT_CODE_TAKEN');
    });

    it.each([
      ['negative seats', { totalSeats: -1 }],
      ['fractional price', { priceCents: 10.5 }],
      ['a past start time', { startsAt: daysFromNow(-1) }],
      ['a malformed date', { startsAt: 'next friday' }],
      ['an invalid code', { code: 'no spaces allowed' }],
    ])('rejects %s with 400', async (_case, override) => {
      await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload(override))
        .expect(400);
    });
  });
});
