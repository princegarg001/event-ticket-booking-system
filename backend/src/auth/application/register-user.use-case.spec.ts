import { EmailAlreadyRegisteredError } from '../domain/auth.errors';
import { FakePasswordHasher } from '../testing/fake-password-hasher';
import { InMemoryUserRepository } from '../testing/in-memory-user.repository';
import { RegisterUser } from './register-user.use-case';

describe('RegisterUser', () => {
  const password = 'correct-horse-battery';
  let users: InMemoryUserRepository;
  let hasher: FakePasswordHasher;
  let registerUser: RegisterUser;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    hasher = new FakePasswordHasher();
    registerUser = new RegisterUser(users, hasher);
  });

  it('hashes the password and creates a user with the USER role', async () => {
    const user = await registerUser.execute({ name: 'Ada', email: 'Ada@Example.com ', password });

    expect(user).toMatchObject({ name: 'Ada', email: 'ada@example.com', role: 'USER' });
    expect(user.id).toEqual(expect.any(String));

    const stored = await users.findByEmail('ada@example.com');
    expect(stored!.passwordHash).not.toBe(password);
    await expect(hasher.verify(password, stored!.passwordHash)).resolves.toBe(true);
  });

  it('never exposes the password hash in its result', async () => {
    const user = await registerUser.execute({ name: 'Ada', email: 'ada@example.com', password });

    expect(user).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await registerUser.execute({ name: 'Ada', email: 'ada@example.com', password });

    await expect(
      registerUser.execute({ name: 'Imposter', email: 'ADA@example.com', password }),
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });
});
