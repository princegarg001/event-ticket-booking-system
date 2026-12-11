import { InvalidValueError } from '../../shared/domain/domain-error';

/** How many tickets one booking is for: always a positive whole number. */
export class TicketCount {
  private constructor(readonly value: number) {}

  static of(value: number): TicketCount {
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new InvalidValueError(
        `Ticket count must be a whole number of at least 1, got ${value}`,
      );
    }
    return new TicketCount(value);
  }
}
