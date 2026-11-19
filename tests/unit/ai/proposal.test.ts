import { describe, expect, it } from 'bun:test';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { proposalFor, proposes } from '@/features/ai/domain/proposal';
import type { Ledger } from '@/features/ai/domain/tool-answers';
import type { ToolCall } from '@/features/ai/domain/tools';
import { toMicros } from '@/lib/money';

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  id: 'r',
  type: 'expense',
  amount: toMicros(-10),
  currency: 'EUR',
  fxRate: 1,
  occurredAt: '2026-08-12T10:00:00.000Z',
  accountId: 'a',
  counterAccountId: null,
  categoryId: null,
  categoryName: null,
  categoryIcon: null,
  categoryColor: null,
  accountName: 'Cash',
  itemsLine: null,
  note: null,
  tagNames: [],
  ...overrides,
});

const ledger = (over: Partial<Ledger>): Ledger => ({
  rows: [],
  drafts: [],
  capped: false,
  accounts: [],
  budgets: [],
  due: [],
  rates: {},
  tags: {},
  ...over,
});

const call = (overrides: Partial<ToolCall>): ToolCall => ({
  tool: 'setBudget',
  text: null,
  account: null,
  category: null,
  amount: null,
  groupBy: 'category',
  days: null,
  from: null,
  to: null,
  ...overrides,
});

const settings = {
  baseCurrency: 'EUR',
  uncategorised: 'Other',
  today: '2026-08-13',
};

describe('proposals', () => {
  it('only change tools make a card', () => {
    expect(proposes('setBudget')).toBe(true);
    expect(proposes('accountBalances')).toBe(false);
  });

  it('a budget card shows the old limit and the new one', () => {
    const made = proposalFor(
      call({ category: 'Food', amount: 400 }),
      ledger({ budgets: [{ name: 'food', limit: 300, spent: 10 }] }),
      settings,
      'p',
    );

    expect(made?.changes[0]).toMatchObject({
      before: '300.00 EUR',
      after: '400.00 EUR',
    });
  });

  it('categorise targets every matching transaction', () => {
    const made = proposalFor(
      call({ tool: 'categorise', text: 'silpo', category: 'Food' }),
      ledger({
        rows: [
          row({ id: 'a', itemsLine: 'Silpo' }),
          row({ id: 'b', itemsLine: 'ATB' }),
        ],
      }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['a']);
  });

  it('posting drafts with no word takes them all', () => {
    const made = proposalFor(
      call({ tool: 'postDrafts' }),
      ledger({ drafts: [row({ id: 'x' }), row({ id: 'y' })] }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['x', 'y']);
    expect(made?.changes[1]?.tone).toBe('expense');
  });

  it('nothing to change makes no card', () => {
    expect(
      proposalFor(call({ tool: 'postDrafts' }), ledger({}), settings, 'p'),
    ).toBeNull();
  });
});
