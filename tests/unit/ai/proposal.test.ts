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
  schedules: [],
  labels: { categories: [], tags: [] },
  look: {
    theme: 'system',
    accent: 'teal',
    saturation: 'normal',
    surface: 'tinted',
  },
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
  args: {},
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

  it('a budget card shows the new period and the leftover rule', () => {
    const made = proposalFor(
      call({
        category: 'Cafes',
        args: { period: 'weekly', rollover: true },
      }),
      ledger({}),
      settings,
      'p',
    );

    expect(made?.changes.map((change) => change.after)).toEqual([
      'budgets.periods.weekly',
      'ai.changes.carried',
    ]);
  });

  it('a new tag goes onto every matching transaction', () => {
    const made = proposalFor(
      call({ tool: 'editTag', text: 'booking', args: { name: 'Vacation' } }),
      ledger({ rows: [row({ id: 'b', itemsLine: 'Booking.com' })] }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['b']);
    expect(made?.changes[0]).toMatchObject({
      label: 'ai.changes.newTag',
      after: 'Vacation',
    });
  });

  it('renaming a category shows the old name and the new one', () => {
    const made = proposalFor(
      call({
        tool: 'editCategory',
        args: { name: 'food', newName: 'Groceries' },
      }),
      ledger({ labels: { categories: ['Food'], tags: [] } }),
      settings,
      'p',
    );

    expect(made?.changes).toEqual([
      { label: 'budgets.category', before: 'Food', after: 'Groceries' },
    ]);
  });

  it('a transfer between currencies follows the stated rate', () => {
    const made = proposalFor(
      call({
        tool: 'addTransfer',
        amount: 8300,
        args: { from: 'mono', to: 'Cash USD', rate: 0.025, fee: 50 },
      }),
      ledger({
        accounts: [
          { name: 'Mono', currency: 'UAH', balance: 0 },
          { name: 'Cash USD', currency: 'USD', balance: 0 },
        ],
      }),
      settings,
      'p',
    );

    expect(made?.changes.map((change) => change.after)).toEqual([
      'Mono · 8300.00 UAH',
      'Cash USD · 207.50 USD',
      '1 UAH = 0.0250 USD',
      '50.00 UAH',
    ]);
  });

  it('a transfer between currencies without a rate makes no card', () => {
    expect(
      proposalFor(
        call({ tool: 'addTransfer', amount: 10, args: { from: 'a', to: 'b' } }),
        ledger({
          accounts: [
            { name: 'a', currency: 'UAH', balance: 0 },
            { name: 'b', currency: 'USD', balance: 0 },
          ],
        }),
        settings,
        'p',
      ),
    ).toBeNull();
  });

  it('a split shows each part and must add up to the whole', () => {
    const rows = [row({ id: 's', itemsLine: 'Silpo', amount: toMicros(-612) })];
    const made = proposalFor(
      call({
        tool: 'splitItems',
        text: 'silpo',
        args: {
          parts: [
            { category: 'Food', amount: 400 },
            { category: 'Home', amount: 212 },
          ],
        },
      }),
      ledger({ rows }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['s']);
    expect(made?.changes.map((change) => change.after)).toEqual([
      'Food · 400.00 EUR',
      'Home · 212.00 EUR',
    ]);

    expect(
      proposalFor(
        call({
          tool: 'splitItems',
          text: 'silpo',
          args: {
            parts: [
              { category: 'Food', amount: 400 },
              { category: 'Home', amount: 100 },
            ],
          },
        }),
        ledger({ rows }),
        settings,
        'p',
      ),
    ).toBeNull();
  });

  it('a note lands on the newest matching transaction', () => {
    const made = proposalFor(
      call({ tool: 'addNote', text: 'rozetka', args: { note: 'for mum' } }),
      ledger({ rows: [row({ id: 'n', itemsLine: 'Rozetka' })] }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['n']);
    expect(made?.changes).toEqual([
      { label: 'transactions.note', before: null, after: 'for mum' },
    ]);
  });

  it('an edit shows only the fields that change', () => {
    const made = proposalFor(
      call({
        tool: 'editTransaction',
        text: 'atb',
        args: { amount: 26, account: 'Mono' },
      }),
      ledger({ rows: [row({ id: 'e', itemsLine: 'ATB' })] }),
      settings,
      'p',
    );

    expect(made?.changes).toEqual([
      {
        label: 'transactions.amount',
        before: '10.00 EUR',
        after: '26.00 EUR',
        tone: 'expense',
      },
      { label: 'transactions.account', before: 'Cash', after: 'Mono' },
    ]);
  });

  it('a look change names the old and the new theme', () => {
    const made = proposalFor(
      call({ tool: 'setAppearance', args: { theme: 'dark', accent: 'teal' } }),
      ledger({}),
      settings,
      'p',
    );

    expect(made?.changes).toEqual([
      {
        label: 'ai.changes.theme',
        before: 'appearance.theme.system',
        after: 'appearance.theme.dark',
        keys: true,
      },
    ]);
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

  it('a new recurring payment shows its amount and how often', () => {
    const made = proposalFor(
      call({
        tool: 'newRecurring',
        args: { name: 'Netflix', amount: 349, frequency: 'monthly' },
      }),
      ledger({}),
      settings,
      'p',
    );

    expect(made?.title).toBe('Netflix');
    expect(made?.changes.map((change) => change.after)).toEqual([
      '349.00 EUR',
      'recurring.frequencies.monthly',
    ]);
  });

  it('editing a recurring payment shows only what changes', () => {
    const made = proposalFor(
      call({ tool: 'editRecurring', args: { name: 'spotify', amount: 229 } }),
      ledger({
        schedules: [
          {
            id: 's',
            name: 'Spotify',
            amount: 199,
            type: 'expense',
            currency: 'UAH',
            frequency: 'monthly',
            accountName: 'Mono',
            categoryName: null,
          },
        ],
      }),
      settings,
      'p',
    );

    expect(made?.targets).toEqual(['s']);
    expect(made?.changes).toEqual([
      {
        label: 'budgets.amount',
        before: '199.00 UAH',
        after: '229.00 UAH',
        tone: 'expense',
      },
    ]);
  });
});
