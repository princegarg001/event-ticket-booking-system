import { type Session, signUp } from './support/auth-helpers';
import { daysFromNow, eventPayload } from './support/event-fixtures';
import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

describe('Cancelling bookings (HTTP + PostgreSQL)', () => {
  let t: TestApp;
  let owner: Session;
  let stranger: Session;
  let eventId: string;
  let bookingId: string;

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
    const admin = await signUp(t, 'ADMIN');
    [owner, stranger] = await Promise.all([signUp(t), signUp(t)]);
    eventId = (
      await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload({ totalSeats: 10 }))
        .expect(201)
    ).body.id;
    bookingId = (
      await t
        .http()
        .post('/bookings')
        .set('Authorization', owner.authorization)
        .send({ eventId, tickets: 4 })
        .expect(201)
    ).body.id;
  });
  afterAll(() => t.app.close());

  const cancel = (session: Session, id = bookingId) =>
    t.http().post(`/bookings/${id}/cancel`).set('Authorization', session.authorization);
  const seatsLeft = async () =>
    (await t.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;

  it('cancels and returns the tickets to availability', async () => {
    expect(await seatsLeft()).toBe(6);

    const res = await cancel(owner).expect(200);

    expect(res.body).toMatchObject({ id: bookingId, status: 'CANCELLED', cancellable: false });
    expect(res.body.cancelledAt).toEqual(expect.any(String));
    expect(await seatsLeft()).toBe(10);
  });

  it('forbids anyone but the owner', async () => {
    const res = await cancel(stranger).expect(403);
    expect(res.body.code).toBe('NOT_BOOKING_OWNER');
    expect(await seatsLeft()).toBe(6);
  });

  it('returns 409 for a second cancellation', async () => {
    await cancel(owner).expect(200);
    const res = await cancel(owner).expect(409);
    expect(res.body.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsLeft()).toBe(10);
  });

  it('returns 422 once the event has started', async () => {
    await t.prisma.event.update({
      where: { id: eventId },
      data: { startsAt: new Date(daysFromNow(-1)) },
    });
    const res = await cancel(owner).expect(422);
    expect(res.body.code).toBe('CANCELLATION_WINDOW_CLOSED');
  });

  it('returns seats exactly once when two cancellations race', async () => {
    const responses = await Promise.all([cancel(owner), cancel(owner), cancel(owner)]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await seatsLeft()).toBe(10);
  });

  it('returns 404 for an unknown booking', async () => {
    await cancel(owner, '6f1c1f43-1b44-4f3e-9a55-111111111111').expect(404);
  });
});
