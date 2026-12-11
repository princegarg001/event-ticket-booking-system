import { Button } from '@/components/ui/Button';
import { type EventItem } from '@/lib/api/types';
import { availabilityOf } from './availability';

const LABELS = { 'sold-out': 'Sold out', started: 'Event started' } as const;

export function BookButton({
  event,
  onBook,
  now,
}: {
  event: EventItem;
  onBook: () => void;
  now?: Date;
}) {
  const availability = availabilityOf(event, now);
  if (!availability.bookable) {
    return (
      <Button variant="secondary" size="sm" disabled>
        {LABELS[availability.reason]}
      </Button>
    );
  }
  return (
    <Button size="sm" onClick={onBook}>
      Book tickets
    </Button>
  );
}
