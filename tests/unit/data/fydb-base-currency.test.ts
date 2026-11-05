import { describe, expect, it } from 'bun:test';

import {
  fydbBaseCurrency,
  readFydbBaseCurrency,
} from '@/features/data/domain/fydb-base-currency';

const accounts = [
  { code: 'UAH', total: 5 },
  { code: 'EUR', total: 2 },
];

describe('fydbBaseCurrency', () => {
  it('believes the backup over the account count', () => {
    expect(fydbBaseCurrency('EUR', accounts)).toBe('EUR');
  });

  it('normalises what the backup says', () => {
    expect(fydbBaseCurrency('  eur ', accounts)).toBe('EUR');
  });

  it('falls back to the commonest account currency when nothing is declared', () => {
    expect(fydbBaseCurrency(null, accounts)).toBe('UAH');
  });

  it('ignores a declaration that is not a currency code', () => {
    for (const nonsense of ['', '  ', 'euro', '12', 'E']) {
      expect(fydbBaseCurrency(nonsense, accounts)).toBe('UAH');
    }
  });

  it('skips accounts whose currency is missing or malformed', () => {
    expect(
      fydbBaseCurrency(null, [
        { code: null, total: 9 },
        { code: 'x', total: 8 },
        { code: 'czk', total: 1 },
      ]),
    ).toBe('CZK');
  });

  it('has nothing to say about an empty backup', () => {
    expect(fydbBaseCurrency(null, [])).toBeNull();
  });
});

describe('readFydbBaseCurrency', () => {
  const backup =
    (declared: string | null) =>
    <T>(sql: string): T[] =>
      (sql.includes('SETTINGSTABLE')
        ? [{ defaultSettings: declared }]
        : [{ code: 'UAH', total: 3 }]) as T[];

  it('reads the base the backup declares, whatever the app uses', () => {
    expect(readFydbBaseCurrency(backup('EUR'))).toBe('EUR');
  });

  it('falls back to the commonest account currency of the backup', () => {
    expect(readFydbBaseCurrency(backup(null))).toBe('UAH');
  });
});
