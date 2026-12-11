import { InvalidValueError } from '../../shared/domain/domain-error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An email address normalised to lower case, so lookups and uniqueness are case-insensitive. */
export class Email {
  private constructor(readonly value: string) {}

  static of(raw: string): Email {
    const normalised = raw.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalised) || normalised.length > 254) {
      throw new InvalidValueError(`"${raw}" is not a valid email address`);
    }
    return new Email(normalised);
  }

  toString(): string {
    return this.value;
  }
}
