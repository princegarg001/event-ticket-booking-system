import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, AUTH_EXPIRED_EVENT, tokenStore } from './client';

const json = (status: number, body: unknown, contentType = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } });

describe('apiFetch', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('sends JSON with the bearer token and query parameters, skipping empty ones', async () => {
    tokenStore.set('abc');
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    await apiFetch('/events', {
      method: 'POST',
      body: { a: 1 },
      query: { name: 'jazz', venue: '' },
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/events?name=jazz');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer abc',
      'Content-Type': 'application/json',
    });
    expect(init?.body).toBe('{"a":1}');
  });

  it('turns a problem document into an ApiError with its code and field errors', async () => {
    fetchMock.mockResolvedValue(
      json(
        400,
        {
          status: 400,
          code: 'VALIDATION_FAILED',
          detail: 'The request contains invalid fields',
          errors: [{ field: 'email', messages: ['email must be an email'] }],
        },
        'application/problem+json',
      ),
    );

    const error = await apiFetch('/auth/register').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
    expect((error as ApiError).forField('email')).toBe('email must be an email');
  });

  it('forgets an expired session and announces it', async () => {
    tokenStore.set('stale');
    fetchMock.mockResolvedValue(json(401, { code: 'UNAUTHORIZED', detail: 'expired' }));
    const listener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, listener);

    await expect(apiFetch('/auth/me')).rejects.toMatchObject({ status: 401 });

    expect(tokenStore.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
  });

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiFetch('/events/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('reports an unreachable server as a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(apiFetch('/events')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
