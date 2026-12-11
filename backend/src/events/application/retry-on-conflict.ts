import { EventConcurrentlyModifiedError } from '../domain/event.errors';

/**
 * Runs a read-modify-write operation, re-running it from a fresh read when an optimistic
 * concurrency check fails. Each attempt re-validates every rule against current state.
 */
export async function retryOnConflict<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!(error instanceof EventConcurrentlyModifiedError) || attempt >= maxAttempts) throw error;
    }
  }
}
