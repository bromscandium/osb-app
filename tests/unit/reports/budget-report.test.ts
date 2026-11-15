import { describe, expect, it } from 'bun:test';

import {
  budgetLines,
  countsAgainst,
} from '@/features/reports/domain/budget-report';

const games = { categoryId: 'games', accountId: null };
const spend = {
  type: 'expense' as const,
  categoryId: 'games',
  accountId: 'cash',
};

describe('what counts against a budget', () => {
  it('counts an expense in its category on any account', () => {
    expect(countsAgainst(games, spend)).toBe(true);
  });

  it('skips income, other categories and other accounts', () => {
    expect(countsAgainst(games, { ...spend, type: 'income' as const })).toBe(
      false,
    );
    expect(countsAgainst(games, { ...spend, categoryId: 'rent' })).toBe(false);
    expect(countsAgainst({ ...games, accountId: 'card' }, spend)).toBe(false);
  });

  it('counts every category when the budget has none', () => {
    expect(
      countsAgainst(
        { categoryId: null, accountId: null },
        { ...spend, categoryId: 'rent' },
      ),
    ).toBe(true);
  });
});

describe('budget lines', () => {
  it('names a line by the budget, falling back to its category', () => {
    const setting = {
      id: 'b',
      categoryId: 'games',
      categoryName: 'Games',
      categoryIcon: null,
      categoryColor: null,
      accountId: null,
      accountName: null,
      amount: 20_000_000,
      currency: 'EUR',
      period: 'monthly' as const,
      endsOn: null,
    };
    const context = { baseCurrency: 'EUR', rateTo: () => 1, unnamed: '—' };

    expect(budgetLines([setting], [], context)[0]?.name).toBe('Games');
    expect(
      budgetLines([{ ...setting, name: 'Fun' }], [], context)[0]?.name,
    ).toBe('Fun');
  });
});
