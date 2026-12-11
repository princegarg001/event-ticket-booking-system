import { randomUUID } from 'node:crypto';
import { type TestApp } from './test-app';

export interface Session {
  userId: string;
  email: string;
  authorization: string;
}

/** Registers through the public API; admins are promoted in the database, never via the API. */
export async function signUp(t: TestApp, role: 'USER' | 'ADMIN' = 'USER'): Promise<Session> {
  const email = `${role.toLowerCase()}-${randomUUID()}@example.com`;
  const password = 'correct-horse-battery';
  const registered = await t
    .http()
    .post('/auth/register')
    .send({ name: `Test ${role}`, email, password })
    .expect(201);
  if (role === 'ADMIN') {
    await t.prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  }
  const login = await t.http().post('/auth/login').send({ email, password }).expect(200);
  return {
    userId: registered.body.id as string,
    email,
    authorization: `Bearer ${login.body.accessToken as string}`,
  };
}
