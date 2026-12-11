import { afterEach, describe, expect, it, vi } from 'vitest';
import { newIdempotencyKey } from './idempotency';

describe('newIdempotencyKey', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is unique per call', () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });

  it('still works where randomUUID is unavailable (plain-HTTP origins)', () => {
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => a.fill(171) });
    expect(newIdempotencyKey()).toBe('ab'.repeat(16));
  });
});
