import { describe, expect, it } from 'bun:test';

import { mergeSplits } from '@/features/transactions/domain/merge-splits';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'one',
  amount: -1_000_000,
  splitGroupId: null,
  categoryName: 'Food',
  categoryIcon: 'Pizza',
  categoryColor: '#fff',
  accountName: 'Cash',
  itemsLine: 'Silpo',
  note: null,
  ...over,
});

describe('mergeSplits', () => {
  it('leaves an ordinary transaction as it is', () => {
    const [held] = mergeSplits([row()]);

    expect(held?.parts).toBe(1);
    expect(held?.row.amount).toBe(-1_000_000);
  });

  it('folds a group into one row that adds the parts up', () => {
    const held = mergeSplits([
      row({ id: 'a', splitGroupId: 'g', amount: -25_000_000 }),
      row({ id: 'b', splitGroupId: 'g', amount: -25_000_000 }),
    ]);

    expect(held).toHaveLength(1);
    expect(held[0]?.parts).toBe(2);
    expect(held[0]?.row.amount).toBe(-50_000_000);
    expect(held[0]?.row.id).toBe('a');
  });

  it('drops the category and account when the parts disagree', () => {
    const [held] = mergeSplits([
      row({ id: 'a', splitGroupId: 'g', categoryName: 'Food' }),
      row({
        id: 'b',
        splitGroupId: 'g',
        categoryName: 'Fun',
        accountName: 'Card',
      }),
    ]);

    expect(held?.row.categoryName).toBeNull();
    expect(held?.row.accountName).toBeNull();
  });

  it('keeps what every part shares', () => {
    const [held] = mergeSplits([
      row({ id: 'a', splitGroupId: 'g' }),
      row({ id: 'b', splitGroupId: 'g' }),
    ]);

    expect(held?.row.categoryName).toBe('Food');
    expect(held?.row.accountName).toBe('Cash');
  });

  it('keeps the order the rows came in', () => {
    const held = mergeSplits([
      row({ id: 'a', splitGroupId: 'g' }),
      row({ id: 'b' }),
      row({ id: 'c', splitGroupId: 'g' }),
    ]);

    expect(held.map((one) => one.row.id)).toEqual(['a', 'b']);
  });
});
