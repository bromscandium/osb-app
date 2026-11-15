import { describe, expect, it } from 'bun:test';

import {
  budgetFilterCount,
  emptyBudgetFilter,
  matchesBudget,
} from '@/features/budgets/domain/filter';

const games = {
  period: 'monthly' as const,
  endsOn: null,
  categoryId: 'games',
  accountId: null,
  baseLimit: 40,
};

describe('budget filter', () => {
  it('lets everything through when empty', () => {
    expect(matchesBudget(games, emptyBudgetFilter())).toBe(true);
    expect(budgetFilterCount(emptyBudgetFilter())).toBe(0);
  });

  it('treats a budget between two dates as the custom period', () => {
    const trip = { ...games, endsOn: '2026-12-20' };

    expect(
      matchesBudget(trip, { ...emptyBudgetFilter(), periods: ['custom'] }),
    ).toBe(true);
    expect(
      matchesBudget(trip, { ...emptyBudgetFilter(), periods: ['monthly'] }),
    ).toBe(false);
  });

  it('keeps an every-account budget out of an account filter', () => {
    expect(
      matchesBudget(games, { ...emptyBudgetFilter(), accountIds: ['cash'] }),
    ).toBe(false);
  });

  it('compares the limit in the base currency', () => {
    expect(
      matchesBudget(games, { ...emptyBudgetFilter(), minAmount: 50 }),
    ).toBe(false);
    expect(budgetFilterCount({ ...emptyBudgetFilter(), maxAmount: 50 })).toBe(
      1,
    );
  });
});
