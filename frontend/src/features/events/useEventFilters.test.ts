import { describe, expect, it } from 'vitest';
import { toApiFilters } from './useEventFilters';

describe('toApiFilters', () => {
  const empty = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

  it('omits empty filters and pages by offset', () => {
    expect(toApiFilters(empty, 2)).toEqual({ limit: 12, offset: 24 });
  });

  it('turns dates into whole-day bounds and prices into cents', () => {
    const filters = toApiFilters(
      {
        ...empty,
        name: ' jazz ',
        from: '2030-01-05',
        to: '2030-01-05',
        minPrice: '10',
        maxPrice: '25.5',
      },
      0,
    );

    expect(filters).toMatchObject({ name: 'jazz', minPriceCents: 1000, maxPriceCents: 2550 });
    expect(new Date(filters.to!).getTime() - new Date(filters.from!).getTime()).toBe(
      86_400_000 - 1,
    );
  });
});
