import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  const valid = {
    DATABASE_URL: 'postgresql://app:app@localhost:5432/db',
    JWT_SECRET: 'a-sufficiently-long-secret',
  };

  it('applies defaults and coerces numbers', () => {
    const env = validateEnv({ ...valid, PORT: '4000' });
    expect(env.PORT).toBe(4000);
    expect(env.BCRYPT_SALT_ROUNDS).toBe(12);
    expect(env.NODE_ENV).toBe('development');
  });

  it('refuses to boot with a weak JWT secret', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('parses the token lifetime into seconds and rejects vague durations', () => {
    expect(validateEnv({ ...valid, JWT_EXPIRES_IN: '15m' }).JWT_EXPIRES_IN).toBe(900);
    expect(validateEnv(valid).JWT_EXPIRES_IN).toBe(86_400);
    expect(() => validateEnv({ ...valid, JWT_EXPIRES_IN: '1 day' })).toThrow(/JWT_EXPIRES_IN/);
  });

  it('requires a database URL', () => {
    expect(() => validateEnv({ JWT_SECRET: valid.JWT_SECRET })).toThrow(/DATABASE_URL/);
  });
});
