import { InvalidValueError } from './domain-error';

/** An amount in minor units (cents). Integers only: no floating-point rounding, ever. */
export class Money {
  private constructor(readonly cents: number) {}

  static ofCents(cents: number): Money {
    if (!Number.isSafeInteger(cents) || cents < 0) {
      throw new InvalidValueError(
        `Amount must be a non-negative whole number of cents, got ${cents}`,
      );
    }
    return new Money(cents);
  }

  times(quantity: number): Money {
    return Money.ofCents(this.cents * quantity);
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }
}
