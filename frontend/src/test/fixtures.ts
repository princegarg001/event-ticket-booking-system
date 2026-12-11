import { type EventItem, type Page } from '@/lib/api/types';

export const anEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'JAZZ-1',
  name: 'Jazz Night',
  description: 'Live quartet',
  venue: 'Blue Note',
  category: 'music',
  startsAt: '2031-01-20T19:00:00Z',
  priceCents: 2500,
  totalSeats: 100,
  availableSeats: 40,
  soldOut: false,
  ...overrides,
});

export const pageOf = <T>(items: T[], total = items.length, limit = 12): Page<T> => ({
  items,
  total,
  limit,
  offset: 0,
});
