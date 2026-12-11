import { config } from 'dotenv';
import path from 'node:path';

/**
 * Points the integration suite at the dedicated test database. CI provides DATABASE_URL
 * directly; locally we read backend/.env and prefer DATABASE_URL_TEST so a test run can
 * never truncate development data.
 */
export function loadTestEnv(): void {
  config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
  process.env.NODE_ENV = 'test';
  if (process.env.DATABASE_URL_TEST) {
    process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
  }
  process.env.JWT_SECRET ??= 'integration-test-secret-value';
  process.env.BCRYPT_SALT_ROUNDS = '4'; // hashing cost is irrelevant to behaviour under test
  // Suites sign up many users from one IP; rate limiting has its own dedicated test.
  process.env.THROTTLE_LIMIT ??= '100000';
  process.env.AUTH_THROTTLE_LIMIT ??= '100000';
}
