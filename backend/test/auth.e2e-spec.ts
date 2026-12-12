import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

describe('Auth (HTTP + PostgreSQL)', () => {
  let t: TestApp;
  const ada = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'correct-horse-battery' };

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(() => resetDatabase(t.prisma));
  afterAll(() => t?.app.close()); // t is unset when setup failed

  describe('POST /auth/register', () => {
    it('creates a USER account and never returns the password hash', async () => {
      const res = await t.http().post('/auth/register').send(ada).expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        name: ada.name,
        email: ada.email,
        role: 'USER',
      });
      const row = await t.prisma.user.findUniqueOrThrow({ where: { email: ada.email } });
      expect(row.passwordHash).not.toContain(ada.password);
    });

    it('returns 409 for an email that is already registered', async () => {
      await t.http().post('/auth/register').send(ada).expect(201);

      const res = await t
        .http()
        .post('/auth/register')
        .send({ ...ada, email: 'ADA@example.com' })
        .expect(409);
      expect(res.body.code).toBe('EMAIL_ALREADY_REGISTERED');
    });

    it('rejects an attempt to self-assign the ADMIN role', async () => {
      await t
        .http()
        .post('/auth/register')
        .send({ ...ada, role: 'ADMIN' })
        .expect(400);
      expect(await t.prisma.user.count()).toBe(0);
    });

    it.each([
      ['a malformed email', { email: 'nope' }],
      ['a short password', { password: 'short' }],
      ['a blank name', { name: '   ' }],
      // bcrypt ignores everything after byte 72; 40 × "é" is 40 characters but 80 bytes.
      ['a password longer than 72 UTF-8 bytes', { password: 'é'.repeat(40) }],
    ])('rejects %s', async (_case, override) => {
      const res = await t
        .http()
        .post('/auth/register')
        .send({ ...ada, ...override })
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('accepts a password of exactly 72 bytes', async () => {
      await t
        .http()
        .post('/auth/register')
        .send({ ...ada, password: 'a'.repeat(72) })
        .expect(201);
    });
  });

  describe('POST /auth/login and GET /auth/me', () => {
    beforeEach(() => t.http().post('/auth/register').send(ada).expect(201));

    it('issues a token that authenticates subsequent requests', async () => {
      const login = await t
        .http()
        .post('/auth/login')
        .send({ email: ada.email, password: ada.password })
        .expect(200);

      expect(login.body).toEqual({
        accessToken: expect.any(String),
        user: expect.objectContaining({ email: ada.email, role: 'USER' }),
      });

      const me = await t
        .http()
        .get('/auth/me')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);
      expect(me.body).toMatchObject({ email: ada.email, name: ada.name });
    });

    it('returns 401 with a vague message for a wrong password', async () => {
      const res = await t
        .http()
        .post('/auth/login')
        .send({ email: ada.email, password: 'wrong-password' })
        .expect(401);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('returns 401 for /auth/me without a token', async () => {
      await t.http().get('/auth/me').expect(401);
    });
  });
});
