import { describe, expect, it } from 'bun:test';

import {
  appliedRate,
  invertText,
  rateResolver,
  rateTargets,
  rateText,
} from '@/features/transactions/domain/rate-fields';

describe('rateTargets', () => {
  it('asks for nothing when everything is the transaction currency', () => {
    expect(
      rateTargets({
        currency: 'EUR',
        accountCurrency: 'EUR',
        baseCurrency: 'EUR',
      }),
    ).toEqual({ account: null, base: null });
  });

  it('asks only for the base rate when the account holds that currency', () => {
    expect(
      rateTargets({
        currency: 'CZK',
        accountCurrency: 'CZK',
        baseCurrency: 'EUR',
      }),
    ).toEqual({ account: null, base: 'EUR' });
  });

  it('never asks the same question twice', () => {
    expect(
      rateTargets({
        currency: 'CZK',
        accountCurrency: 'EUR',
        baseCurrency: 'EUR',
      }),
    ).toEqual({ account: 'EUR', base: null });
  });

  it('asks both when the account and the base disagree', () => {
    expect(
      rateTargets({
        currency: 'CZK',
        accountCurrency: 'UAH',
        baseCurrency: 'EUR',
      }),
    ).toEqual({ account: 'UAH', base: 'EUR' });
  });

  it('ignores the case of a currency code', () => {
    expect(
      rateTargets({
        currency: 'eur',
        accountCurrency: 'EUR',
        baseCurrency: 'eUr',
      }),
    ).toEqual({ account: null, base: null });
  });

  it('asks for the base rate when no account is chosen yet', () => {
    expect(
      rateTargets({
        currency: 'CZK',
        accountCurrency: null,
        baseCurrency: 'EUR',
      }),
    ).toEqual({ account: null, base: 'EUR' });
  });
});

describe('appliedRate', () => {
  it('reads the rate back out of the two sums', () => {
    expect(appliedRate(60, 2.47)).toBeCloseTo(0.0411667, 6);
  });

  it('ignores the sign of an expense', () => {
    expect(appliedRate(-60, -2.47)).toBeCloseTo(0.0411667, 6);
  });

  it('has no rate to report without an amount', () => {
    expect(appliedRate(0, 5)).toBe(0);
  });
});

describe('rateText', () => {
  it('keeps a small rate readable', () => {
    expect(rateText(0.0411666666)).toBe('0.041167');
  });

  it('drops trailing zeroes', () => {
    expect(rateText(1.5)).toBe('1.5');
    expect(rateText(24)).toBe('24');
  });

  it('says nothing when there is no rate', () => {
    expect(rateText(0)).toBe('');
    expect(rateText(Number.NaN)).toBe('');
  });
});

describe('rateResolver', () => {
  const live = () => 99;

  it('lets a typed account rate answer for the account currency', () => {
    const rate = rateResolver({
      accountRate: 25,
      baseRate: null,
      accountCurrency: 'UAH',
      baseCurrency: 'EUR',
      live,
    });

    expect(rate('UAH')).toBe(25);
    expect(rate('EUR')).toBe(99);
  });

  it('lets a typed base rate answer for the base currency', () => {
    const rate = rateResolver({
      accountRate: null,
      baseRate: 0.04,
      accountCurrency: 'CZK',
      baseCurrency: 'EUR',
      live,
    });

    expect(rate('EUR')).toBe(0.04);
    expect(rate('CZK')).toBe(99);
  });

  it('gives the account rate the last word when it is also the base', () => {
    const rate = rateResolver({
      accountRate: 25,
      baseRate: 30,
      accountCurrency: 'EUR',
      baseCurrency: 'EUR',
      live,
    });

    expect(rate('EUR')).toBe(25);
  });

  it('asks the table when nothing was typed', () => {
    const rate = rateResolver({
      accountRate: null,
      baseRate: null,
      accountCurrency: 'UAH',
      baseCurrency: 'EUR',
      live,
    });

    expect(rate('UAH')).toBe(99);
  });
});

describe('invertText', () => {
  it('turns one direction into the other', () => {
    expect(invertText('0.019231')).toBe('51.999376');
    expect(invertText('52')).toBe('0.019231');
  });

  it('reads a comma the way a keyboard writes it', () => {
    expect(invertText('0,5')).toBe('2');
  });

  it('has nothing to say about nothing', () => {
    expect(invertText('')).toBe('');
    expect(invertText('0')).toBe('');
    expect(invertText('-2')).toBe('');
  });
});
