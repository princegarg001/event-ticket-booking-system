import { randomUUID } from 'node:crypto';

const DAY_MS = 86_400_000;

export const daysFromNow = (days: number): string =>
  new Date(Date.now() + days * DAY_MS).toISOString();

/** A valid create-event payload with a unique code; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: `EV-${randomUUID().slice(0, 8)}`,
    name: 'Jazz Night',
    description: 'Live quartet',
    venue: 'Blue Note',
    category: 'Music',
    startsAt: daysFromNow(30),
    priceCents: 2500,
    totalSeats: 100,
    ...overrides,
  };
}
