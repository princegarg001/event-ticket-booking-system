import { type UserRepository } from '../application/user.repository';
import { type User } from '../domain/user';

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  findByEmail(email: string): Promise<User | null> {
    const match = [...this.users.values()].find((u) => u.email.value === email.toLowerCase());
    return Promise.resolve(match ?? null);
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.users.get(id) ?? null);
  }

  create(user: User): Promise<void> {
    this.users.set(user.id, user);
    return Promise.resolve();
  }
}
