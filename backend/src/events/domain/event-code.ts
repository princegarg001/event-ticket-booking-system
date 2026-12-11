import { InvalidValueError } from '../../shared/domain/domain-error';

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

/** Human-readable unique identifier for an event, e.g. `JAZZ-2030`. Case-insensitive. */
export class EventCode {
  private constructor(readonly value: string) {}

  static of(raw: string): EventCode {
    const normalised = raw.trim().toUpperCase();
    if (!CODE_PATTERN.test(normalised)) {
      throw new InvalidValueError(
        'Event code must be 3-32 characters of letters, digits and hyphens, starting with a letter or digit',
      );
    }
    return new EventCode(normalised);
  }

  equals(other: EventCode): boolean {
    return this.value === other.value;
  }
}
