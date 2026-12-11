import { type User } from '../domain/user';

export const USER_REPOSITORY = Symbol('UserRepository');

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  /** Inserts a new user. */
  create(user: User): Promise<void>;
}
