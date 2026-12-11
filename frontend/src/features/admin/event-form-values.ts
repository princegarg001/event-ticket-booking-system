import { type EventInput, type EventItem } from '@/lib/api/types';

/** ISO instant to the value a datetime-local input expects, in the viewer's time zone. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Only the fields that differ from the original: a PATCH must not overwrite others' edits. */
export function changedFields(original: EventItem, next: EventInput): Partial<EventInput> {
  const changes: Partial<EventInput> = {};
  for (const key of Object.keys(next) as Array<keyof EventInput>) {
    const before = key === 'startsAt' ? new Date(original.startsAt).toISOString() : original[key];
    if (before !== next[key]) Object.assign(changes, { [key]: next[key] });
  }
  return changes;
}
