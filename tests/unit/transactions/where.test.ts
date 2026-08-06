import { describe, expect, it } from 'bun:test';

import { emptyFilter } from '@/features/transactions/domain/filter';
import { filterConditions } from '@/features/transactions/domain/where';

describe('filterConditions', () => {
  it('asks for nothing when the filter is empty', () => {
    expect(filterConditions(emptyFilter())).toHaveLength(0);
  });

  it('constrains each chosen dimension once', () => {
    const filter = {
      ...emptyFilter(),
      types: ['expense' as const],
      accountIds: ['a'],
      categoryIds: ['c'],
    };

    expect(filterConditions(filter)).toHaveLength(3);
  });

  it('turns a period into a date constraint', () => {
    const today = new Date('2026-08-06T10:00:00.000Z');

    expect(
      filterConditions({ ...emptyFilter(), period: 'thisMonth' }, today),
    ).toHaveLength(1);
  });

  it('constrains an amount from either end', () => {
    expect(filterConditions({ ...emptyFilter(), minAmount: 10 })).toHaveLength(
      1,
    );
    expect(
      filterConditions({ ...emptyFilter(), minAmount: 10, maxAmount: 90 }),
    ).toHaveLength(2);
  });

  it('asks for every word of a search, not the phrase', () => {
    expect(
      filterConditions({ ...emptyFilter(), query: 'aroma kava' }),
    ).toHaveLength(2);
  });

  it('ignores a query that is only whitespace', () => {
    expect(filterConditions({ ...emptyFilter(), query: '   ' })).toHaveLength(
      0,
    );
  });
});
