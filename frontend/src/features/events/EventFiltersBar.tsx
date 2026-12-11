import { Button } from '@/components/ui/Button';
import { DebouncedTextField } from '@/components/ui/DebouncedTextField';
import { TextField } from '@/components/ui/TextField';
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
  const hasFilters = Object.values(value).some(Boolean);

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
      <DebouncedTextField
        label="Venue"
        placeholder="Any venue"
        value={value.venue}
        onDebouncedChange={(venue) => onChange({ venue })}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="category" className="text-sm font-medium text-slate-700">
          Category
        </label>
        <select
          id="category"
          value={value.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm capitalize text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <TextField
        label="From"
        type="date"
        value={value.from}
        onChange={(e) => onChange({ from: e.target.value })}
      />
      <TextField
        label="To"
        type="date"
        value={value.to}
        min={value.from || undefined}
        onChange={(e) => onChange({ to: e.target.value })}
      />
      <TextField
        label="Min price"
        type="number"
        inputMode="decimal"
        min={0}
        placeholder="0"
        value={value.minPrice}
        onChange={(e) => onChange({ minPrice: e.target.value })}
      />
      <TextField
        label="Max price"
        type="number"
        inputMode="decimal"
        min={0}
        placeholder="Any"
        value={value.maxPrice}
        onChange={(e) => onChange({ maxPrice: e.target.value })}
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
