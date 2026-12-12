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
  afterAll(() => t?.app.close()); // t is unset when setup failed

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

  describe('PATCH /events/:id', () => {
    const createAs = async (session: Session, override: Record<string, unknown> = {}) =>
      (
        await t
          .http()
          .post('/events')
          .set('Authorization', session.authorization)
          .send(eventPayload(override))
          .expect(201)
      ).body as { id: string; code: string };

    it('lets an admin change selected fields', async () => {
      const event = await createAs(admin);

      const res = await t
        .http()
        .patch(`/events/${event.id}`)
        .set('Authorization', admin.authorization)
        .send({ name: 'Late Jazz', priceCents: 3000 })
        .expect(200);

      expect(res.body).toMatchObject({ name: 'Late Jazz', priceCents: 3000, code: event.code });
    });

    it('is forbidden to regular users', async () => {
      const event = await createAs(admin);
      await t
        .http()
        .patch(`/events/${event.id}`)
        .set('Authorization', user.authorization)
        .send({ name: 'Hijacked' })
        .expect(403);
    });

    it('returns 409 when the new code belongs to another event', async () => {
      const [first, second] = [await createAs(admin), await createAs(admin)];

      const res = await t
        .http()
        .patch(`/events/${second.id}`)
        .set('Authorization', admin.authorization)
        .send({ code: first.code.toLowerCase() })
        .expect(409);
      expect(res.body.code).toBe('EVENT_CODE_TAKEN');
    });

    it('returns 422 when capacity would drop below seats already sold', async () => {
      const event = await createAs(admin, { totalSeats: 10 });
      await t.prisma.event.update({ where: { id: event.id }, data: { availableSeats: 4 } });

      const res = await t
        .http()
        .patch(`/events/${event.id}`)
        .set('Authorization', admin.authorization)
        .send({ totalSeats: 5 })
        .expect(422);
      expect(res.body.code).toBe('SEATS_BELOW_SOLD');
    });

    it('returns 404 for an unknown event and 400 for a malformed id', async () => {
      await t
        .http()
        .patch('/events/6f1c1f43-1b44-4f3e-9a55-111111111111')
        .set('Authorization', admin.authorization)
        .send({ name: 'x' })
        .expect(404);
      await t
        .http()
        .patch('/events/not-a-uuid')
        .set('Authorization', admin.authorization)
        .send({ name: 'x' })
        .expect(400);
    });
  });

  describe('DELETE /events/:id', () => {
    const create = async () =>
      (
        await t
          .http()
          .post('/events')
          .set('Authorization', admin.authorization)
          .send(eventPayload())
          .expect(201)
      ).body as { id: string };

    it('lets an admin delete an event without bookings', async () => {
      const event = await create();

      await t
        .http()
        .delete(`/events/${event.id}`)
        .set('Authorization', admin.authorization)
        .expect(204);
      expect(await t.prisma.event.count()).toBe(0);
    });

    it('is forbidden to regular users', async () => {
      const event = await create();
      await t
        .http()
        .delete(`/events/${event.id}`)
        .set('Authorization', user.authorization)
        .expect(403);
    });

    it('refuses while confirmed bookings exist', async () => {
      const event = await create();
      await t.prisma.booking.create({
        data: {
          id: '0e0b7b3e-6f0a-4c39-9a3e-222222222222',
          userId: user.userId,
          eventId: event.id,
          ticketCount: 2,
          unitPriceCents: 2500,
          totalCents: 5000,
        },
      });

      const res = await t
        .http()
        .delete(`/events/${event.id}`)
        .set('Authorization', admin.authorization)
        .expect(409);
      expect(res.body.code).toBe('EVENT_HAS_ACTIVE_BOOKINGS');
    });

    it('returns 404 for an unknown event', async () => {
      await t
        .http()
        .delete('/events/6f1c1f43-1b44-4f3e-9a55-111111111111')
        .set('Authorization', admin.authorization)
        .expect(404);
    });
  });

  describe('POST /events/:id/seats', () => {
    it('lets an admin add seats, raising capacity and availability', async () => {
      const event = (
        await t
          .http()
          .post('/events')
          .set('Authorization', admin.authorization)
          .send(eventPayload({ totalSeats: 2 }))
          .expect(201)
      ).body as { id: string };

      const res = await t
        .http()
        .post(`/events/${event.id}/seats`)
        .set('Authorization', admin.authorization)
        .send({ count: 3 })
        .expect(200);

      expect(res.body).toMatchObject({ totalSeats: 5, availableSeats: 5 });
    });

    it('is forbidden to regular users and validates the count', async () => {
      const event = (
        await t
          .http()
          .post('/events')
          .set('Authorization', admin.authorization)
          .send(eventPayload())
          .expect(201)
      ).body as { id: string };

      await t
        .http()
        .post(`/events/${event.id}/seats`)
        .set('Authorization', user.authorization)
        .send({ count: 3 })
        .expect(403);
      await t
        .http()
        .post(`/events/${event.id}/seats`)
        .set('Authorization', admin.authorization)
        .send({ count: 0 })
        .expect(400);
    });
  });
});
