import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { DebouncedTextField } from '@/components/ui/DebouncedTextField';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/lib/cn';
import { type FilterForm } from './useEventFilters';

const CATEGORIES = ['music', 'comedy', 'conference', 'food', 'sports', 'theatre', 'film'];

export function EventFiltersBar({
  value,
  onChange,
  onReset,
}: {
  value: FilterForm;
  onChange: (patch: Partial<FilterForm>) => void;
  onReset: () => void;
}) {
  const refinements = [
    value.venue,
    value.category,
    value.from,
    value.to,
    value.minPrice,
    value.maxPrice,
  ];
  const activeRefinements = refinements.filter(Boolean).length;
  const hasFilters = Boolean(value.name) || activeRefinements > 0;
  // On phones the refinements fold away behind a toggle; from `sm` up they are always shown.
  const [expanded, setExpanded] = useState(activeRefinements > 0);
  const refinement = cn(!expanded && 'hidden sm:flex');

  return (
    <section
      aria-label="Search and filter events"
      className="grid gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Free text is debounced so typing does not fire a request per keystroke. */}
      <DebouncedTextField
        label="Search events"
        placeholder="Jazz, festival, summit…"
        type="search"
        value={value.name}
        onDebouncedChange={(name) => onChange({ name })}
        className="sm:col-span-2"
      />
      <Button
        variant="secondary"
        size="sm"
        className="sm:hidden"
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
      >
        {expanded
          ? 'Hide filters'
          : `More filters${activeRefinements ? ` (${activeRefinements})` : ''}`}
      </Button>
      <DebouncedTextField
        label="Venue"
        placeholder="Any venue"
        value={value.venue}
        onDebouncedChange={(venue) => onChange({ venue })}
        className={refinement}
      />
      <div className={cn('flex flex-col gap-1.5', refinement)}>
        <label htmlFor="category" className="text-sm font-medium text-slate-700">
          Category
        </label>
        <select
          id="category"
          value={value.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c[0].toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
      </div>
      <TextField
        label="From"
        type="date"
        value={value.from}
        onChange={(e) => onChange({ from: e.target.value })}
        className={refinement}
      />
      <TextField
        label="To"
        type="date"
        value={value.to}
        min={value.from || undefined}
        onChange={(e) => onChange({ to: e.target.value })}
        className={refinement}
      />
      <TextField
        label="Min price"
        type="number"
        inputMode="decimal"
        min={0}
        placeholder="0"
        value={value.minPrice}
        onChange={(e) => onChange({ minPrice: e.target.value })}
        className={refinement}
      />
      <TextField
        label="Max price"
        type="number"
        inputMode="decimal"
        min={0}
        placeholder="Any"
        value={value.maxPrice}
        onChange={(e) => onChange({ maxPrice: e.target.value })}
        className={refinement}
      />
      {hasFilters && (
        <div className="flex items-end sm:col-span-2 lg:col-span-4">
          <Button variant="ghost" size="sm" onClick={onReset}>
            Clear all filters
          </Button>
        </div>
      )}
    </section>
  );
}
