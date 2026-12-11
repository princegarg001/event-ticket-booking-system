const currency = import.meta.env.VITE_CURRENCY ?? 'INR';
const locale = currency === 'INR' ? 'en-IN' : undefined;

const money = new Intl.NumberFormat(locale, { style: 'currency', currency });
const dateTime = new Intl.DateTimeFormat(locale, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** Formats integer minor units (cents/paise) as currency. */
export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

/** Major units typed by a person (e.g. "12.50") to integer minor units, or undefined. */
export function toCents(major: string): number | undefined {
  if (major.trim() === '') return undefined;
  const value = Number(major);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : undefined;
}

export function pluralise(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
