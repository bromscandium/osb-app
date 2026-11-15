import { describe, expect, it } from 'bun:test';

import { frequentCodes, nearEnd } from '@/features/rates/domain/currency-picks';

const available = new Set(['USD', 'EUR', 'UAH', 'CZK', 'PLN', 'GBP', 'JPY']);

describe('frequent currencies', () => {
  it('starts with dollar, euro and hryvnia before anything is used', () => {
    expect(frequentCodes([], available, 'fiat')).toEqual(['USD', 'EUR', 'UAH']);
  });

  it('shows at most five of the most used, in their order', () => {
    expect(
      frequentCodes(
        ['CZK', 'EUR', 'PLN', 'GBP', 'UAH', 'JPY'],
        available,
        'fiat',
      ),
    ).toEqual(['CZK', 'EUR', 'PLN', 'GBP', 'UAH']);
  });

  it('falls back to the starters of a kind nothing was used in', () => {
    expect(
      frequentCodes(['CZK'], new Set(['BTC', 'ETH', 'SOL']), 'crypto'),
    ).toEqual(['BTC', 'SOL', 'ETH']);
  });

  it('skips a used code that is no longer offered', () => {
    expect(frequentCodes(['XYZ', 'CZK'], available, 'fiat')).toEqual(['CZK']);
  });
});

describe('loading more', () => {
  it('asks for the next page near the bottom only', () => {
    expect(nearEnd(0, 400, 2000)).toBe(false);
    expect(nearEnd(1500, 400, 2000)).toBe(true);
  });
});
