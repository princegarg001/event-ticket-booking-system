import { type PasswordHasher } from '../application/password-hasher';

/** Deterministic and instant — keeps use-case tests in the millisecond range. */
export class FakePasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`hashed:${plain}`);
  }

  verify(plain: string, digest: string): Promise<boolean> {
    return Promise.resolve(digest === `hashed:${plain}`);
  }
}
