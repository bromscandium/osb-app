import { describe, expect, it } from 'bun:test';

import { importedAmount } from '@/features/data/domain/fydb-amounts';

describe('importedAmount', () => {
  it('reads a foreign purchase as the money that was actually spent', () => {
    const result = importedAmount(
      { amount: -4_527_725, currency: 'CZK', conversionRate: 24.294764300438 },
      'EUR',
    );

    expect(result.currency).toBe('CZK');
    expect(Math.round(result.amount / 10_000) / 100).toBeCloseTo(-110, 1);
  });

  it('keeps a rate that converts back to the base currency', () => {
    const result = importedAmount(
      { amount: -4_527_725, currency: 'CZK', conversionRate: 24.294764300438 },
      'EUR',
    );

    expect(Math.round(result.amount * result.fxRate)).toBe(-4_527_725);
  });

  it('leaves an amount already in the base currency untouched', () => {
    const result = importedAmount(
      { amount: -1_200_000, currency: 'EUR', conversionRate: 1 },
      'EUR',
    );

    expect(result).toEqual({
      amount: -1_200_000,
      currency: 'EUR',
      fxRate: 1,
    });
  });

  it('does not care about the case a currency was written in', () => {
    expect(
      importedAmount(
        { amount: 500, currency: 'eur', conversionRate: 12 },
        'EUR',
      ).fxRate,
    ).toBe(1);
  });

  it('falls back to the base currency when the backup names none', () => {
    expect(
      importedAmount(
        { amount: 500, currency: null, conversionRate: null },
        'EUR',
      ).currency,
    ).toBe('EUR');
  });

  it('refuses only a rate that would erase the amount', () => {
    for (const rate of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = importedAmount(
        { amount: -1_000_000, currency: 'UAH', conversionRate: rate },
        'EUR',
      );

      expect(result.amount).toBe(-1_000_000);
      expect(result.fxRate).toBe(1);
    }
  });

  it('takes a rate below zero, which Bluecoins writes and counts', () => {
    const result = importedAmount(
      {
        amount: -1_569_826,
        currency: 'UAH',
        conversionRate: -9.55523032488951,
      },
      'EUR',
    );

    expect(Math.round(result.amount / 10_000) / 100).toBeCloseTo(15, 2);
    expect(Math.round(result.amount * result.fxRate)).toBe(-1_569_826);
  });

  it('keeps the sign, so an expense stays an expense', () => {
    expect(
      importedAmount(
        { amount: -100, currency: 'UAH', conversionRate: 51 },
        'EUR',
      ).amount,
    ).toBeLessThan(0);
  });

  it('rounds to whole micros so nothing drifts', () => {
    const result = importedAmount(
      { amount: -333_333, currency: 'INR', conversionRate: 106.35190160988 },
      'EUR',
    );

    expect(Number.isInteger(result.amount)).toBe(true);
  });
});
