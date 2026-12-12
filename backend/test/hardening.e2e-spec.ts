import { createTestApp, type TestApp } from './support/test-app';

describe('Operational endpoints and hardening', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t?.app.close()); // t is unset when setup failed

  it('reports health with a database round trip', async () => {
    await t.http().get('/health').expect(200, { status: 'ok', database: 'up' });
  });

  it('sends security headers', async () => {
    const res = await t.http().get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('enables row-level security on every table, so a hosted REST layer cannot read them', async () => {
    // Supabase exposes the public schema over its REST API; with RLS on and no policies, that
    // API sees nothing, while the app (the tables' owner) is unaffected.
    const rows = await t.prisma.$queryRaw<{ table: string; rls: boolean }[]>`
      SELECT c.relname AS "table", c.relrowsecurity AS rls
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = current_schema() AND c.relkind = 'r'
       ORDER BY c.relname`;

    expect(rows.map((r) => r.table)).toEqual(
      expect.arrayContaining(['_prisma_migrations', 'bookings', 'events', 'users']),
    );
    expect(rows.filter((r) => !r.rls).map((r) => r.table)).toEqual([]);
  });

  it('answers unknown routes with a problem document', async () => {
    const res = await t.http().get('/nope').expect(404);
    expect(res.headers['content-type']).toMatch(/problem\+json/);
  });
});
