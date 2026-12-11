import { compare, hash } from 'bcryptjs';
import { type PasswordHasher } from '../application/password-hasher';

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly saltRounds: number) {}

  hash(plain: string): Promise<string> {
    return hash(plain, this.saltRounds);
  }

  verify(plain: string, digest: string): Promise<boolean> {
    return compare(plain, digest);
  }
}
