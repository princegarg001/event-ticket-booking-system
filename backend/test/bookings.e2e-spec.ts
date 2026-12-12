import { type Session, signUp } from './support/auth-helpers';
import { daysFromNow, eventPayload } from './support/event-fixtures';
import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

describe('Booking tickets (HTTP + PostgreSQL)', () => {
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

  const createEvent = async (override: Record<string, unknown> = {}) =>
    (
      await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload({ priceCents: 2500, totalSeats: 10, ...override }))
        .expect(201)
    ).body as { id: string; name: string };

  const book = (eventId: string, tickets: unknown, session: Session = user) =>
    t
      .http()
      .post('/bookings')
      .set('Authorization', session.authorization)
      .send({ eventId, tickets });

  const availableSeats = async (eventId: string) =>
    (await t.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;

  it('requires authentication', async () => {
    const event = await createEvent();
    await t.http().post('/bookings').send({ eventId: event.id, tickets: 1 }).expect(401);
  });

  it('books tickets at the current price and takes the seats', async () => {
    const event = await createEvent();

    const res = await book(event.id, 3).expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      eventId: event.id,
      event: { id: event.id, name: event.name },
      tickets: 3,
      unitPriceCents: 2500,
      totalCents: 7500,
      status: 'CONFIRMED',
      cancellable: true,
      cancelledAt: null,
    });
    expect(await availableSeats(event.id)).toBe(7);
    const row = await t.prisma.booking.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(row).toMatchObject({ userId: user.userId, ticketCount: 3, totalCents: 7500 });
  });

  it('sells exactly the remaining seats, after which the event reads as sold out', async () => {
    const event = await createEvent({ totalSeats: 4 });

    await book(event.id, 4).expect(201);

    const res = await t.http().get(`/events/${event.id}`).expect(200);
    expect(res.body).toMatchObject({ availableSeats: 0, soldOut: true });
  });

  it('returns 422 when asking for more seats than are left, leaving seats unchanged', async () => {
    const event = await createEvent({ totalSeats: 2 });

    const res = await book(event.id, 3).expect(422);

    expect(res.body).toMatchObject({ code: 'INSUFFICIENT_SEATS' });
    expect(await availableSeats(event.id)).toBe(2);
    expect(await t.prisma.booking.count()).toBe(0);
  });

  it('returns 422 for an event that has already started', async () => {
    const event = await createEvent();
    await t.prisma.event.update({
      where: { id: event.id },
      data: { startsAt: new Date(daysFromNow(-1)) },
    });

    const res = await book(event.id, 1).expect(422);
    expect(res.body.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 for an unknown event', async () => {
    await book('6f1c1f43-1b44-4f3e-9a55-111111111111', 1).expect(404);
  });

  it.each([0, -1, 1.5, '2', null])('rejects %p tickets with 400', async (tickets) => {
    const event = await createEvent();
    await book(event.id, tickets).expect(400);
  });

  it('keeps the price a booking was made at when the event price changes', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, 2).expect(201)).body as { id: string };

    await t
      .http()
      .patch(`/events/${event.id}`)
      .set('Authorization', admin.authorization)
      .send({ priceCents: 9900 })
      .expect(200);

    const row = await t.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ unitPriceCents: 2500, totalCents: 5000 });
  });

  it('never oversells under concurrent demand for the last seats', async () => {
    const event = await createEvent({ totalSeats: 10 });

    const responses = await Promise.all(Array.from({ length: 25 }, () => book(event.id, 1)));

    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(10);
    expect(statuses.filter((s) => s === 422)).toHaveLength(15);
    expect(
      responses.filter((r) => r.status === 422).every((r) => r.body.code === 'INSUFFICIENT_SEATS'),
    ).toBe(true);
    expect(await availableSeats(event.id)).toBe(0);
    const sold = await t.prisma.booking.aggregate({ _sum: { ticketCount: true } });
    expect(sold._sum.ticketCount).toBe(10);
  });
});

describe('Idempotent booking over HTTP', () => {
  let t: TestApp;
  let user: Session;
  let eventId: string;

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
    const admin = await signUp(t, 'ADMIN');
    user = await signUp(t, 'USER');
    eventId = (
      await t
        .http()
        .post('/events')
        .set('Authorization', admin.authorization)
        .send(eventPayload({ totalSeats: 10 }))
        .expect(201)
    ).body.id;
  });
  afterAll(() => t?.app.close()); // t is unset when setup failed

  const book = (key: string, tickets = 2) =>
    t
      .http()
      .post('/bookings')
      .set('Authorization', user.authorization)
      .set('Idempotency-Key', key)
      .send({ eventId, tickets });

  it('replays the original response for a retried request', async () => {
    const first = await book('retry-me').expect(201);
    const retry = await book('retry-me').expect(201);

    expect(retry.headers['idempotent-replayed']).toBe('true');
    expect(first.headers['idempotent-replayed']).toBe('false');
    expect(retry.body).toEqual(first.body);
    expect(await t.prisma.booking.count()).toBe(1);
  });

  it('creates exactly one booking for simultaneous duplicates', async () => {
    const responses = await Promise.all(Array.from({ length: 6 }, () => book('double-click')));

    expect(responses.every((r) => r.status === 201)).toBe(true);
    expect(new Set(responses.map((r) => r.body.id)).size).toBe(1);
    const event = await t.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.availableSeats).toBe(8);
  });

  it('returns 422 when a key is reused for a different request', async () => {
    await book('k', 2).expect(201);
    const res = await book('k', 3).expect(422);
    expect(res.body.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('rejects a malformed key', async () => {
    await book('x'.repeat(101)).expect(400);
    await book('has spaces').expect(400);
  });
});
