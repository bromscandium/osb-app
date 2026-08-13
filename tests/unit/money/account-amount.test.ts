import { describe, expect, it } from 'bun:test';

import {
  frozenMoney,
  inAccountCurrency,
} from '@/features/transactions/domain/account-amount';
import { rateBetweenSums } from '@/features/transactions/domain/draft';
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

describe('frozenMoney', () => {
  const rates: Record<string, number> = { EUR: 1, UAH: 48.5 };
  const base = {
    amount: toMicros(-100),
    currency: 'UAH',
    baseCurrency: 'EUR',
    accountCurrency: 'UAH',
    counterCurrency: null,
    rateTo: (currency: string) => (rates[currency] ?? 1) / rates.UAH!,
  };

  it('keeps the rate to the base currency, which nothing used to write', () => {
    expect(frozenMoney(base).fxRate).toBeCloseTo(1 / 48.5, 6);
  });

  it('leaves the rate at one when the money is already the base', () => {
    expect(
      frozenMoney({ ...base, currency: 'EUR', accountCurrency: 'EUR' }).fxRate,
    ).toBe(1);
  });

  it('converts back to the base currency exactly', () => {
    const money = frozenMoney(base);

    expect(fromMicros(money.accountAmount) * money.fxRate).toBeCloseTo(
      -100 / 48.5,
      6,
    );
  });

  it('credits the other side of a transfer, sign flipped', () => {
    const money = frozenMoney({ ...base, counterCurrency: 'UAH' });

    expect(fromMicros(money.counterAmount ?? toMicros(0))).toBe(100);
  });

  it('leaves no counter amount when there is no other side', () => {
    expect(frozenMoney(base).counterAmount).toBeNull();
  });

  it('holds the account amount in the account’s own money', () => {
    const money = frozenMoney({ ...base, accountCurrency: 'EUR' });

    expect(fromMicros(money.accountAmount)).toBeCloseTo(-100 / 48.5, 4);
  });
});

describe('a rate typed by hand', () => {
  it('belongs to the account it was typed for, not to every conversion', () => {
    const typed = 48.5;
    const table: Record<string, number> = { EUR: 1, USD: 1.1, UAH: 48.5 };

    const money = frozenMoney({
      amount: toMicros(-100),
      currency: 'UAH',
      baseCurrency: 'USD',
      accountCurrency: 'UAH',
      counterCurrency: null,
      rateTo: (currency) =>
        currency === 'UAH' ? typed : (table[currency] ?? 1) / table.UAH!,
    });

    expect(fromMicros(money.accountAmount)).toBe(-100);
    expect(money.fxRate).toBeCloseTo(1.1 / 48.5, 6);
  });
});

describe('a transfer between currencies', () => {
  const legs = {
    amount: toMicros(-100),
    currency: 'EUR',
    baseCurrency: 'EUR',
    accountCurrency: 'EUR',
    counterCurrency: 'UAH',
    rateTo: () => 48.5,
  };

  it('credits exactly what arrived, not what the table thinks', () => {
    const money = frozenMoney({ ...legs, received: Number(toMicros(4790)) });

    expect(fromMicros(money.accountAmount)).toBe(-100);
    expect(fromMicros(money.counterAmount ?? toMicros(0))).toBe(4790);
  });

  it('falls back to the table when nothing was typed', () => {
    const money = frozenMoney(legs);

    expect(fromMicros(money.counterAmount ?? toMicros(0))).toBe(4850);
  });

  it('reads what arrived as a size, whichever sign it was given', () => {
    const money = frozenMoney({ ...legs, received: Number(toMicros(-4790)) });

    expect(fromMicros(money.counterAmount ?? toMicros(0))).toBe(4790);
  });

  it('ignores a zero, which says nothing about the rate', () => {
    const money = frozenMoney({ ...legs, received: 0 });

    expect(fromMicros(money.counterAmount ?? toMicros(0))).toBe(4850);
  });
});

describe('a rate read from two sums', () => {
  it('is what the bank actually gave', () => {
    expect(rateBetweenSums(100, 4790)).toBeCloseTo(47.9, 5);
  });

  it('reads a size, not a direction', () => {
    expect(rateBetweenSums(-100, 4790)).toBeCloseTo(47.9, 5);
  });

  it('refuses to divide by nothing', () => {
    expect(rateBetweenSums(0, 4790)).toBeNull();
  });
});
