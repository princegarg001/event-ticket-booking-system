import { expect, request, test, type APIRequestContext } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000';
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'Admin123!';

const unique = Date.now().toString(36);
const eventName = `E2E Gig ${unique}`;
let api: APIRequestContext;
let eventId: string;

test.beforeAll(async () => {
  const login = await (
    await request.newContext({ baseURL: API_URL })
  ).post('/auth/login', {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(login.ok(), 'seeded admin must exist — run `npm run seed` in backend/').toBeTruthy();
  const { accessToken } = (await login.json()) as { accessToken: string };
  api = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` },
  });

  const created = await api.post('/events', {
    data: {
      code: `E2E-${unique}`.toUpperCase(),
      name: eventName,
      description: 'Created by the Playwright journey',
      venue: 'Test Hall',
      category: 'music',
      startsAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
      priceCents: 1500,
      totalSeats: 5,
    },
  });
  expect(created.status()).toBe(201);
  eventId = ((await created.json()) as { id: string }).id;
});

test.afterAll(async () => {
  // Leave no trace: the journey cancels its booking, so the event can be deleted. This keeps
  // a shared or live demo database clean when the journey is run against it.
  if (eventId) await api.delete(`/events/${eventId}`);
  await api.dispose();
});

test('a new visitor registers, books tickets, and cancels them', async ({ page }) => {
  // Register (which signs the visitor in)
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Playwright Pat');
  await page.getByLabel('Email').fill(`pat-${unique}@example.com`);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('link', { name: 'My bookings' })).toBeVisible();

  // Find the event
  await page.getByLabel('Search events').fill(eventName);
  const card = page.locator('article').filter({ hasText: eventName });
  await expect(card).toBeVisible();
  await expect(card).toContainText('5 seats left');

  // Book two tickets
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'More tickets' }).click();
  await expect(dialog.getByTestId('booking-total')).toContainText('30.00');
  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog).toContainText('2 tickets booked');

  // See it in My bookings, then cancel it
  await dialog.getByRole('link', { name: 'View my bookings' }).click();
  const row = page.getByRole('listitem').filter({ hasText: eventName });
  await expect(row).toContainText('Confirmed');
  await row.getByRole('button', { name: 'Cancel booking' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel booking' }).click();
  await expect(row).toContainText('Cancelled');
  await expect(row.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);

  // The seats are back on sale
  const event = await api.get(`/events/${eventId}`);
  expect(((await event.json()) as { availableSeats: number }).availableSeats).toBe(5);
});
