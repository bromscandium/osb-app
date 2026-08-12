import { describe, expect, it } from 'bun:test';

import { inAccountCurrency } from '@/features/transactions/domain/account-amount';
import { fromMicros, toMicros } from '@/lib/money';

const held = (input: Parameters<typeof inAccountCurrency>[0]) =>
  fromMicros(inAccountCurrency(input));

describe('inAccountCurrency', () => {
  it('leaves an amount already in the account’s money alone', () => {
    expect(
      held({
        amount: toMicros(-120),
        currency: 'UAH',
        accountCurrency: 'UAH',
        rate: 43.5,
      }),
    ).toBe(-120);
  });

  it('ignores the case a currency was written in', () => {
    expect(
      held({
        amount: toMicros(10),
        currency: 'eur',
        accountCurrency: 'EUR',
        rate: 99,
      }),
    ).toBe(10);
  });

  it('carries a foreign amount across at the rate it was given', () => {
    expect(
      held({
        amount: toMicros(10),
        currency: 'EUR',
        accountCurrency: 'UAH',
        rate: 48.5,
      }),
    ).toBeCloseTo(485, 2);
  });

  it('keeps the sign, so an expense stays an expense', () => {
    expect(
      held({
        amount: toMicros(-10),
        currency: 'EUR',
        accountCurrency: 'UAH',
        rate: 48.5,
      }),
    ).toBeLessThan(0);
  });

  it('refuses a rate that would erase the amount', () => {
    for (const rate of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        held({
          amount: toMicros(7),
          currency: 'EUR',
          accountCurrency: 'UAH',
          rate,
        }),
      ).toBe(7);
    }
  });

  it('rounds to whole micros so a balance cannot drift', () => {
    expect(
      Number.isInteger(
        inAccountCurrency({
          amount: toMicros(0.07),
          currency: 'EUR',
          accountCurrency: 'INR',
          rate: 106.35190160988,
        }),
      ),
    ).toBe(true);
  });
});
