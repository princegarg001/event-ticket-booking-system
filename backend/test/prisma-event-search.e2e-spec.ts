import { describeEventSearchContract } from '../src/events/testing/event-search.contract';
import { PrismaEventRepository } from '../src/events/infrastructure/prisma-event.repository';
import { createTestApp, resetDatabase, type TestApp } from './support/test-app';

let t: TestApp;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(() => t?.app.close()); // t is unset when setup failed

describeEventSearchContract('PostgreSQL', async () => {
  await resetDatabase(t.prisma);
  return new PrismaEventRepository(t.prisma);
});
