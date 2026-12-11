import { InvalidCredentialsError } from '../domain/auth.errors';
import { FakePasswordHasher } from '../testing/fake-password-hasher';
import { FakeTokenIssuer } from '../testing/fake-token-issuer';
import { InMemoryUserRepository } from '../testing/in-memory-user.repository';
import { LoginUser } from './login-user.use-case';
import { RegisterUser } from './register-user.use-case';

describe('LoginUser', () => {
  const credentials = { email: 'ada@example.com', password: 'correct-horse-battery' };
  let loginUser: LoginUser;

  beforeEach(async () => {
    const users = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    await new RegisterUser(users, hasher).execute({ name: 'Ada', ...credentials });
    loginUser = new LoginUser(users, hasher, new FakeTokenIssuer());
  });

  it('returns an access token carrying the user id and role for valid credentials', async () => {
    const result = await loginUser.execute({ ...credentials, email: ' ADA@example.com' });

    expect(result.user).toMatchObject({ email: 'ada@example.com', role: 'USER' });
    expect(FakeTokenIssuer.decode(result.accessToken)).toEqual({
      sub: result.user.id,
      role: 'USER',
    });
  });

  it.each([
    ['a wrong password', { ...credentials, password: 'not-the-password' }],
    ['an unknown email', { ...credentials, email: 'nobody@example.com' }],
    ['a malformed email', { ...credentials, email: 'not-an-email' }],
  ])('rejects %s with the same vague error', async (_case, attempt) => {
    await expect(loginUser.execute(attempt)).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
});
