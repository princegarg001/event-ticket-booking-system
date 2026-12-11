import { InvalidValueError } from '../../shared/domain/domain-error';
import { TicketCount } from './ticket-count';

describe('TicketCount', () => {
  it.each([1, 2, 500])('accepts %p', (n) => {
    expect(TicketCount.of(n).value).toBe(n);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %p', (n) => {
    expect(() => TicketCount.of(n)).toThrow(InvalidValueError);
  });
});
