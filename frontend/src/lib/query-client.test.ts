import { describe, expect, it } from 'vitest';
import { ApiError } from './api/client';
import { queryClient } from './query-client';

type RetryPolicy = (failureCount: number, error: unknown) => boolean;
const retry = queryClient.getDefaultOptions().queries?.retry as RetryPolicy;

describe('query retry policy', () => {
  it('retries a transient failure, at most twice', () => {
    const offline = new TypeError('Failed to fetch');

    expect(retry(0, offline)).toBe(true);
    expect(retry(1, offline)).toBe(true);
    expect(retry(2, offline)).toBe(false);
  });

  it('retries server errors, which may recover', () => {
    expect(retry(0, new ApiError(503, 'HTTP_503', 'Unavailable'))).toBe(true);
  });

  it.each([400, 401, 403, 404, 409, 422, 429])(
    'never retries a %i, which will not fix itself',
    (status) => {
      expect(retry(0, new ApiError(status, 'ANY', 'Client error'))).toBe(false);
    },
  );
});
