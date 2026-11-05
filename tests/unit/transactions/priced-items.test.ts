import { describe, expect, it } from 'bun:test';

import { pricedItems } from '@/features/transactions/domain/priced-items';
import { microsFromRaw } from '@/lib/money';

const whole = microsFromRaw(-342_600_000);

describe('what a purchase cost, line by line', () => {
  it('gives the whole amount to an item standing alone', () => {
    const [only] = pricedItems([{ name: 'coffee', amount: null }], whole);

    expect(only?.amount).toBe(342_600_000);
  });

  it('leaves a lone item its own price when it has one', () => {
    const [only] = pricedItems([{ name: 'coffee', amount: 50 }], whole);

    expect(only?.amount).toBe(50);
  });

  it('puts the priced ones first, dearest at the top', () => {
    const shown = pricedItems(
      [
        { name: 'water', amount: null },
        { name: 'coffee', amount: 50 },
        { name: 'meat', amount: 400 },
      ],
      whole,
    );

    expect(shown.map((one) => one.name)).toEqual(['meat', 'coffee', 'water']);
  });

  it('holds its ground when nothing was priced', () => {
    const shown = pricedItems(
      [
        { name: 'water', amount: null },
        { name: 'coffee', amount: null },
      ],
      whole,
    );

    expect(shown.map((one) => one.name)).toEqual(['water', 'coffee']);
  });
});
