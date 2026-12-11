// Captures README screenshots from a running stack (API :3000, web :5173, seeded DB).
//   node e2e/capture-screenshots.mjs
import { chromium } from '@playwright/test';

const WEB = process.env.E2E_WEB_URL ?? 'http://localhost:5173';
const OUT = new URL('../../docs/screenshots/', import.meta.url);
const shot = (page, name) => page.screenshot({ path: new URL(`${name}.png`, OUT).pathname.replace(/^\/([A-Z]:)/, '$1'), fullPage: false });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });

await page.goto(`${WEB}/`);
await page.getByText(/events? found/).waitFor();
await shot(page, '01-events');

await page.goto(`${WEB}/login`);
await page.getByLabel('Email').fill('user@example.com');
await page.getByLabel('Password').fill('User1234!');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.getByRole('link', { name: 'My bookings' }).waitFor();

await page.getByLabel('Category').selectOption('music');
await page.getByText(/events? found/).waitFor();
const card = page.locator('article').first();
await card.getByRole('button', { name: 'Book tickets' }).click();
await page.getByRole('button', { name: 'More tickets' }).click();
await shot(page, '02-booking-dialog');
await page.getByRole('button', { name: 'Confirm booking' }).click();
await page.getByText(/tickets? booked/).waitFor();
await page.getByRole('link', { name: 'View my bookings' }).click();
await page.getByRole('listitem').first().waitFor();
await shot(page, '03-my-bookings');

await page.getByRole('button', { name: 'Sign out' }).click();
await page.goto(`${WEB}/login`);
await page.getByLabel('Email').fill('admin@example.com');
await page.getByLabel('Password').fill('Admin123!');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.getByRole('link', { name: 'Manage events' }).click();
await page.getByRole('table').waitFor();
await shot(page, '04-admin');

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${WEB}/`);
await page.getByText(/events? found/).waitFor();
await shot(page, '05-mobile');

await browser.close();
console.log('screenshots written to docs/screenshots');
