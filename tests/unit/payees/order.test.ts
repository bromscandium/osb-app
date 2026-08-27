import { describe, expect, it } from 'bun:test';

import { inOrder } from '@/features/payees/domain/order';

const rows = [
  { name: 'Silpo', usage: 12 },
  { name: 'ATB', usage: 40 },
  { name: 'Aroma', usage: 12 },
  { name: 'Wine shop', usage: 1 },
];

const named = (order: 'most' | 'least' | 'name') =>
  inOrder(rows, order, 'en').map((row) => row.name);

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

  it('sorts by name when that is what was asked', () => {
    expect(named('name')).toEqual(['Aroma', 'ATB', 'Silpo', 'Wine shop']);
  });

  it('leaves the list it was given alone', () => {
    inOrder(rows, 'least', 'en');
    expect(rows[0]?.name).toBe('Silpo');
  });
});
