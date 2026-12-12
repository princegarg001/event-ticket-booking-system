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

  it('answers unknown routes with a problem document', async () => {
    const res = await t.http().get('/nope').expect(404);
    expect(res.headers['content-type']).toMatch(/problem\+json/);
  });
});
