import { describe, expect, it } from 'bun:test';

import {
  inOrder,
  namesIn,
  type PayeeOrder,
} from '@/features/payees/domain/order';

const rows = [
  { name: 'Silpo', usage: 12 },
  { name: 'ATB', usage: 40 },
  { name: 'Aroma', usage: 12 },
  { name: 'Wine shop', usage: 1 },
];

const compare = namesIn('en');

const named = (order: PayeeOrder) =>
  inOrder(rows, order, compare).map((row) => row.name);

describe('putting the items in an order', () => {
  it('leads with the ones used most', () => {
    expect(named('most')).toEqual(['ATB', 'Aroma', 'Silpo', 'Wine shop']);
  });

  it('turns that around for the ones used least', () => {
    expect(named('least')).toEqual(['Wine shop', 'Aroma', 'Silpo', 'ATB']);
  });

  it('settles a tie by name, so the order never wobbles', () => {
    expect(named('most').slice(1, 3)).toEqual(['Aroma', 'Silpo']);
    expect(named('least').slice(1, 3)).toEqual(['Aroma', 'Silpo']);
  });

  it('runs down the alphabet, and back up it', () => {
    expect(named('az')).toEqual(['Aroma', 'ATB', 'Silpo', 'Wine shop']);
    expect(named('za')).toEqual(['Wine shop', 'Silpo', 'ATB', 'Aroma']);
  });

  it('leaves the list it was given alone', () => {
    inOrder(rows, 'least', compare);
    expect(rows[0]?.name).toBe('Silpo');
  });
});

describe('comparing names', () => {
  it('ignores case and accent, so a list reads as one alphabet', () => {
    expect(compare('aroma', 'Aroma')).toBe(0);
    expect(compare('ATB', 'aroma')).toBeGreaterThan(0);
  });

  it('reads a number as a number', () => {
    expect(compare('Shop 2', 'Shop 10')).toBeLessThan(0);
  });
});
