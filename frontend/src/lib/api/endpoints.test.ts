import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './client';
import { api } from './endpoints';

vi.mock('./client', () => ({ apiFetch: vi.fn().mockResolvedValue(undefined) }));
const call = vi.mocked(apiFetch);

/** Pins every client call to the API route, method and headers the backend exposes. */
describe('api endpoints', () => {
  beforeEach(() => call.mockClear());

  it.each([
    [
      'register',
      () => api.auth.register({ name: 'A', email: 'a@x.io', password: 'p' }),
      '/auth/register',
      'POST',
    ],
    ['login', () => api.auth.login({ email: 'a@x.io', password: 'p' }), '/auth/login', 'POST'],
    ['me', () => api.auth.me(), '/auth/me', undefined],
    ['search', () => api.events.search({ name: 'jazz' }), '/events', undefined],
    ['get event', () => api.events.get('e1'), '/events/e1', undefined],
    ['create event', () => api.events.create({} as never), '/events', 'POST'],
    ['update event', () => api.events.update('e1', { name: 'x' }), '/events/e1', 'PATCH'],
    ['delete event', () => api.events.remove('e1'), '/events/e1', 'DELETE'],
    ['add seats', () => api.events.addSeats('e1', 5), '/events/e1/seats', 'POST'],
    ['my bookings', () => api.bookings.mine({ status: 'CONFIRMED' }), '/bookings/me', undefined],
    ['cancel', () => api.bookings.cancel('b1'), '/bookings/b1/cancel', 'POST'],
  ])('%s → %s %s', async (_name, invoke, path, method) => {
    await invoke();
    const [calledPath, options] = call.mock.calls[0];
    expect(calledPath).toBe(path);
    expect(options?.method).toBe(method);
  });

  it('sends the idempotency key with a booking', async () => {
    await api.bookings.create({ eventId: 'e1', tickets: 2 }, 'key-1');
    expect(call).toHaveBeenCalledWith('/bookings', {
      method: 'POST',
      body: { eventId: 'e1', tickets: 2 },
      headers: { 'Idempotency-Key': 'key-1' },
    });
  });
});
