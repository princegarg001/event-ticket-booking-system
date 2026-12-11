import { Money } from '../../shared/domain/money';
import { Event, type EventProps } from '../domain/event';
import { EventCode } from '../domain/event-code';

let sequence = 0;

/** Builds an event in any state (sold seats, started, ...) without going through create rules. */
export function anEvent(
  overrides: Partial<Omit<EventProps, 'code'>> & { code?: string } = {},
): Event {
  sequence += 1;
  const { code, ...rest } = overrides;
  return Event.restore({
    id: `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`,
    code: EventCode.of(code ?? `EV-${sequence}`),
    name: 'Jazz Night',
    description: 'Live quartet',
    venue: 'Blue Note',
    category: 'music',
    startsAt: new Date('2030-02-01T19:30:00Z'),
    price: Money.ofCents(2500),
    totalSeats: 100,
    availableSeats: 100,
    version: 0,
    ...rest,
  });
}
