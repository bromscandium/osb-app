import { describe, expect, it } from 'bun:test';

import {
  activePayeeFilterCount,
  emptyPayeeFilter,
  MOST_AT_LEAST,
  readAtLeast,
} from '@/features/payees/domain/filter';

describe('the item filter', () => {
  it('starts on expenses, most used first, counting nothing out', () => {
    expect(emptyPayeeFilter()).toEqual({
      order: 'most',
      kind: 'expense',
      atLeast: 0,
    });
  });

  it('counts only what was moved off its default', () => {
    const empty = emptyPayeeFilter();

    expect(activePayeeFilterCount(empty)).toBe(0);
    expect(activePayeeFilterCount({ ...empty, order: 'az' })).toBe(1);
    expect(
      activePayeeFilterCount({ ...empty, order: 'az', kind: 'income' }),
    ).toBe(2);
    expect(
      activePayeeFilterCount({
        ...empty,
        order: 'az',
        kind: 'income',
        atLeast: 3,
      }),
    ).toBe(3);
  });
});

describe('reading a minimum that was typed by hand', () => {
  it('takes a whole number', () => {
    expect(readAtLeast('7')).toBe(7);
    expect(readAtLeast('7.9')).toBe(7);
  });

  it('reads an empty field, a minus and nonsense as no minimum', () => {
    expect(readAtLeast('')).toBe(0);
    expect(readAtLeast('-4')).toBe(0);
    expect(readAtLeast('lots')).toBe(0);
  });

  it('will not go past the highest it offers', () => {
    expect(readAtLeast('100000')).toBe(MOST_AT_LEAST);
  });
});
