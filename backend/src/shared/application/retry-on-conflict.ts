import { ConcurrencyConflictError } from '../domain/domain-error';

/**
 * Runs a read-modify-write operation, re-running it from a fresh read when it loses a race
 * (a ConcurrencyConflictError). Each attempt re-validates every rule against current state.
 */
export async function retryOnConflict<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!(error instanceof ConcurrencyConflictError) || attempt >= maxAttempts) throw error;
    }
  }
}
