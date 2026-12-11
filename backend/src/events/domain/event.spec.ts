import { Event, type NewEventProps } from './event';
import { EventCode } from './event-code';
import { InvalidValueError } from '../../shared/domain/domain-error';
import { Money } from '../../shared/domain/money';

const now = new Date('2030-01-01T10:00:00Z');
const tomorrow = new Date('2030-01-02T19:30:00Z');

const valid = (overrides: Partial<NewEventProps> = {}): NewEventProps => ({
  code: EventCode.of('JAZZ-2030'),
  name: 'Jazz Night',
  description: 'Live quartet',
  venue: 'Blue Note',
  category: 'Music',
  startsAt: tomorrow,
  price: Money.ofCents(2500),
  totalSeats: 100,
  ...overrides,
});

describe('EventCode', () => {
  it('normalises to upper case and trims', () => {
    expect(EventCode.of('  jazz-2030 ').value).toBe('JAZZ-2030');
  });

  it.each(['', 'ab', 'has space', 'emoji🎷', 'x'.repeat(33)])('rejects %p', (raw) => {
    expect(() => EventCode.of(raw)).toThrow(InvalidValueError);
  });
});

describe('Money', () => {
  it('holds whole minor units and multiplies exactly', () => {
    expect(Money.ofCents(1999).times(3).cents).toBe(5997);
  });

  it.each([-1, 1.5, Number.NaN])('rejects %p cents', (cents) => {
    expect(() => Money.ofCents(cents)).toThrow(InvalidValueError);
  });
});

describe('Event.create', () => {
  it('starts with every seat available and a normalised category', () => {
    const event = Event.create(valid({ category: '  Music ' }), now);

    expect(event.totalSeats).toBe(100);
    expect(event.availableSeats).toBe(100);
    expect(event.category).toBe('music');
    expect(event.version).toBe(0);
  });

  it('rejects an event that would start in the past', () => {
    expect(() => Event.create(valid({ startsAt: new Date('2029-12-31T00:00:00Z') }), now)).toThrow(
      InvalidValueError,
    );
  });

  it.each([-1, 2.5])('rejects %p total seats', (totalSeats) => {
    expect(() => Event.create(valid({ totalSeats }), now)).toThrow(InvalidValueError);
  });

  it.each(['name', 'venue', 'category'] as const)('requires a non-blank %s', (field) => {
    expect(() => Event.create(valid({ [field]: '   ' }), now)).toThrow(InvalidValueError);
  });
});
