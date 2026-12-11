import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { type EventFilters } from '@/lib/api/types';
import { toCents } from '@/lib/format';

export const PAGE_SIZE = 12;

/** Raw form values, kept in the URL so searches are shareable and survive a refresh. */
export interface FilterForm {
  name: string;
  venue: string;
  category: string;
  from: string; // yyyy-mm-dd
  to: string; // yyyy-mm-dd
  minPrice: string; // major units
  maxPrice: string;
}

const KEYS: Array<keyof FilterForm> = [
  'name',
  'venue',
  'category',
  'from',
  'to',
  'minPrice',
  'maxPrice',
];

export function useEventFilters() {
  const [params, setParams] = useSearchParams();

  const form = useMemo(
    () => Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ''])) as unknown as FilterForm,
    [params],
  );
  const page = Math.max(0, Number(params.get('page') ?? 0) || 0);

  const update = useCallback(
    (patch: Partial<FilterForm> & { page?: number }) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(patch)) {
            if (value === '' || value === undefined || value === 0) next.delete(key);
            else next.set(key, String(value));
          }
          if (patch.page === undefined) next.delete('page'); // any filter change restarts paging
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);

  return { form, page, update, reset };
}

/** Form values to API filters: dates become whole-day bounds in local time, prices cents. */
export function toApiFilters(form: FilterForm, page: number): EventFilters {
  return {
    name: form.name.trim() || undefined,
    venue: form.venue.trim() || undefined,
    category: form.category.trim() || undefined,
    from: form.from ? new Date(`${form.from}T00:00:00`).toISOString() : undefined,
    to: form.to ? new Date(`${form.to}T23:59:59.999`).toISOString() : undefined,
    minPriceCents: toCents(form.minPrice),
    maxPriceCents: toCents(form.maxPrice),
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  };
}
