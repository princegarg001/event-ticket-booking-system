import { Throttle } from '@nestjs/throttler';

/**
 * Credential endpoints get a far tighter budget than the API default, to blunt
 * credential stuffing and password guessing. Tunable via AUTH_THROTTLE_LIMIT.
 */
export const AuthThrottle = () =>
  Throttle({ default: { limit: Number(process.env.AUTH_THROTTLE_LIMIT ?? 10), ttl: 60_000 } });
