import { compare } from 'bcryptjs';
import { InMemoryUserRepository } from '../testing/in-memory-user.repository';
import { RegisterUser } from './register-user.use-case';

describe('RegisterUser', () => {
  const password = 'correct-horse-battery';

  it('hashes the password and creates a user with the USER role', async () => {
    const users = new InMemoryUserRepository();
    const registerUser = new RegisterUser(users, { saltRounds: 4 });

    const user = await registerUser.execute({ name: 'Ada', email: 'Ada@Example.com ', password });

    expect(user).toMatchObject({ name: 'Ada', email: 'ada@example.com', role: 'USER' });
    expect(user.id).toEqual(expect.any(String));

    const stored = await users.findByEmail('ada@example.com');
    expect(stored).not.toBeNull();
    expect(stored!.passwordHash).not.toContain(password);
    await expect(compare(password, stored!.passwordHash)).resolves.toBe(true);
  });

  it('never exposes the password hash in its result', async () => {
    const registerUser = new RegisterUser(new InMemoryUserRepository(), { saltRounds: 4 });

    const user = await registerUser.execute({ name: 'Ada', email: 'ada@example.com', password });

    expect(user).not.toHaveProperty('passwordHash');
  });
});
