import { describe, expect, it } from 'vitest';
import { formatMoney, pluralise, toCents } from './format';

describe('format', () => {
  it('formats minor units as currency without float drift', () => {
    expect(formatMoney(2550)).toMatch(/25\.50/);
    expect(formatMoney(0)).toMatch(/0\.00/);
  });

  it('turns typed major units into integer cents', () => {
    expect(toCents('12.5')).toBe(1250);
    expect(toCents('0.1')).toBe(10);
    expect(toCents('')).toBeUndefined();
    expect(toCents('-1')).toBeUndefined();
    expect(toCents('abc')).toBeUndefined();
  });

  it('pluralises', () => {
    expect(pluralise(1, 'seat')).toBe('1 seat');
    expect(pluralise(3, 'seat')).toBe('3 seats');
  });
});
