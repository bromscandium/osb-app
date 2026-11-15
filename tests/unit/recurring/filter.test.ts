import { describe, expect, it } from 'bun:test';

import {
  emptyRecurringFilter,
  matchesRecurring,
  recurringFilterCount,
} from '@/features/recurring/domain/filter';

const rent = {
  frequency: 'monthly' as const,
  type: 'expense',
  accountId: 'cash',
  categoryId: 'home',
  baseAmount: -500,
};

describe('recurring filter', () => {
  it('lets everything through when empty', () => {
    expect(matchesRecurring(rent, emptyRecurringFilter())).toBe(true);
    expect(recurringFilterCount(emptyRecurringFilter())).toBe(0);
  });

  it('keeps only the chosen periods, types, accounts and categories', () => {
    const filter = { ...emptyRecurringFilter(), periods: ['weekly' as const] };

    expect(matchesRecurring(rent, filter)).toBe(false);
    expect(
      matchesRecurring(rent, { ...emptyRecurringFilter(), types: ['income'] }),
    ).toBe(false);
    expect(
      matchesRecurring(rent, {
        ...emptyRecurringFilter(),
        accountIds: ['cash'],
        categoryIds: ['home'],
      }),
    ).toBe(true);
  });

  it('compares the size of the amount in the base currency', () => {
    expect(
      matchesRecurring(rent, { ...emptyRecurringFilter(), minAmount: 400 }),
    ).toBe(true);
    expect(
      matchesRecurring(rent, { ...emptyRecurringFilter(), maxAmount: 400 }),
    ).toBe(false);
  });

  it('counts each group that narrows the list once', () => {
    expect(
      recurringFilterCount({
        ...emptyRecurringFilter(),
        minAmount: 1,
        maxAmount: 9,
        types: ['expense'],
      }),
    ).toBe(2);
  });
});
