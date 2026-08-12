import { describe, expect, it } from 'bun:test';

import {
  baseAmount,
  isBaseCurrency,
  totalInBase,
} from '@/lib/money/base-amount';

const row = (amount: number, currency: string, fxRate: number) => ({
  amount,
  currency,
  fxRate,
});

describe('baseAmount', () => {
  it('leaves an amount already in the base currency alone', () => {
    expect(Number(baseAmount(row(-8500000, 'EUR', 43.5), 'EUR'))).toBe(
      -8500000,
    );
  });

  it('ignores the currency case', () => {
    expect(isBaseCurrency(row(0, 'eur', 1), 'EUR')).toBe(true);
  });

  it('applies the rate the transaction was recorded with', () => {
    expect(Number(baseAmount(row(-1000000, 'UAH', 0.023), 'EUR'))).toBe(-23000);
  });

  it('keeps the sign, so an expense stays an expense', () => {
    expect(Number(baseAmount(row(-1000000, 'USD', 0.92), 'EUR'))).toBeLessThan(
      0,
    );
    expect(
      Number(baseAmount(row(1000000, 'USD', 0.92), 'EUR')),
    ).toBeGreaterThan(0);
  });

  it('falls back to one rather than zeroing an amount', () => {
    for (const rate of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(Number(baseAmount(row(-1000000, 'USD', rate), 'EUR'))).toBe(
        -1000000,
      );
    }
  });

  it('rounds to whole micros so a total never drifts', () => {
    expect(
      Number.isInteger(Number(baseAmount(row(-333333, 'USD', 0.917), 'EUR'))),
    ).toBe(true);
  });

  it('sums a mixed-currency ledger in one currency', () => {
    const rows = [
      row(-1000000, 'EUR', 1),
      row(-1000000, 'UAH', 0.023),
      row(2000000, 'EUR', 1),
    ];

    expect(Number(totalInBase(rows, 'EUR'))).toBe(977000);
  });
});

describe('a rate below zero', () => {
  it('is honoured, because Bluecoins writes and counts one', () => {
    expect(
      Number(baseAmount(row(-1_569_826, 'UAH', -9.55523032488951), 'EUR')),
    ).toBeCloseTo(15_000_000, -4);
  });

  it('is still refused when it would erase the amount', () => {
    for (const rate of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(Number(baseAmount(row(7_000_000, 'UAH', rate), 'EUR'))).toBe(
        7_000_000,
      );
    }
  });
});
