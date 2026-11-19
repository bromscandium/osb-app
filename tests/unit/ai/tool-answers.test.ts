import { describe, expect, it } from 'bun:test';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { runTool, type Ledger } from '@/features/ai/domain/tool-answers';
import type { ToolCall } from '@/features/ai/domain/tools';
import { toMicros } from '@/lib/money';

const toolText = (...args: Parameters<typeof runTool>): string =>
  runTool(...args).text;

let seq = 0;

const row = (overrides: Partial<CategoryRow> = {}): CategoryRow => ({
  id: `row-${(seq += 1)}`,
  type: 'expense',
  amount: toMicros(-10),
  currency: 'EUR',
  fxRate: 1,
  occurredAt: '2026-08-12T10:00:00.000Z',
  accountId: 'a',
  counterAccountId: null,
  categoryId: 'food',
  categoryName: 'Food',
  categoryIcon: null,
  categoryColor: null,
  accountName: 'Cash',
  itemsLine: null,
  note: null,
  tagNames: [],
  ...overrides,
});

const settings = {
  baseCurrency: 'EUR',
  uncategorised: 'Other',
  today: '2026-08-13',
};

const ledger = (over: Partial<Ledger> = {}): Ledger => ({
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
  tool: 'searchTransactions',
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

describe('searchTransactions', () => {
  const rows = [
    row({ itemsLine: 'Pizza Day', amount: toMicros(-12) }),
    row({ itemsLine: "Domino's", note: 'pizza night', amount: toMicros(-25) }),
    row({ itemsLine: 'Silpo', accountName: 'Mono', amount: toMicros(-40) }),
  ];

  it('counts and totals what the word touches', () => {
    const answer = toolText(
      call({ text: 'pizza' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('Found 2');
    expect(answer).toContain('-37.00 EUR');
  });

  it('searches one account when told to', () => {
    const answer = toolText(
      call({ text: 'silpo', account: 'mono' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('Found 1');
  });

  it('counts every transaction in the period when given no word', () => {
    expect(
      toolText(
        call({ from: '2026-08-01', to: '2026-08-31' }),
        ledger({ rows }),
        settings,
      ),
    ).toContain(`Found ${rows.length} transactions`);
  });

  it('answers zero for a month with no transactions, not a failure', () => {
    const answer = runTool(
      call({ from: '2026-03-01', to: '2026-03-31' }),
      ledger({ rows }),
      settings,
    );

    expect(answer.text).toContain('Found 0 transactions');
    expect(answer.cited).toEqual([]);
  });
});

describe('spendingBy', () => {
  const rows = [
    row({
      categoryName: 'Rent',
      itemsLine: 'Landlord',
      amount: toMicros(-800),
    }),
    row({
      categoryName: 'Food',
      itemsLine: 'Silpo',
      accountName: 'Mono',
      amount: toMicros(-100),
    }),
  ];

  it('groups by category by default, largest first', () => {
    const answer = toolText(
      call({ tool: 'spendingBy' }),
      ledger({ rows }),
      settings,
    );

    expect(answer.split('\n')[0]).toContain('Rent');
  });

  it('groups by payee when asked', () => {
    const answer = toolText(
      call({ tool: 'spendingBy', groupBy: 'payee' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('Landlord');
  });

  it('groups by account when asked', () => {
    const answer = toolText(
      call({ tool: 'spendingBy', groupBy: 'account' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('Mono');
  });

  it('groups by tag, counting a row under each tag it carries', () => {
    const tagged = row({ amount: toMicros(-50) });
    const answer = toolText(
      call({ tool: 'spendingBy', groupBy: 'tag' }),
      ledger({ rows: [tagged], tags: { [tagged.id]: ['holiday', 'family'] } }),
      settings,
    );

    expect(answer).toContain('holiday');
    expect(answer).toContain('family');
  });

  it('leaves income out', () => {
    const answer = toolText(
      call({ tool: 'spendingBy' }),
      ledger({ rows: [row({ type: 'income', amount: toMicros(900) })] }),
      settings,
    );

    expect(answer).toContain('Nothing');
  });
});

describe('budgetStatus', () => {
  it('says what is left', () => {
    const answer = toolText(
      call({ tool: 'budgetStatus' }),
      ledger({
        budgets: [
          {
            name: 'Food',
            limit: Number(toMicros(500)),
            spent: Number(toMicros(-120)),
          },
        ],
      }),
      settings,
    );

    expect(answer).toContain('120.00 EUR of 500.00 EUR');
    expect(answer).toContain('380.00 EUR left');
  });

  it('says how far over it went', () => {
    const answer = toolText(
      call({ tool: 'budgetStatus' }),
      ledger({
        budgets: [
          {
            name: 'Food',
            limit: Number(toMicros(100)),
            spent: Number(toMicros(-150)),
          },
        ],
      }),
      settings,
    );

    expect(answer).toContain('50.00 EUR over');
  });

  it('says so when none are set', () => {
    expect(toolText(call({ tool: 'budgetStatus' }), ledger(), settings)).toBe(
      'No budgets set.',
    );
  });
});

describe('comparePeriods', () => {
  it('measures this period against the one before it', () => {
    const answer = toolText(
      call({ tool: 'comparePeriods', from: '2026-08-01', to: '2026-08-31' }),
      ledger({
        rows: [
          row({
            occurredAt: '2026-08-10T10:00:00.000Z',
            amount: toMicros(-120),
          }),
          row({
            occurredAt: '2026-07-10T10:00:00.000Z',
            amount: toMicros(-100),
          }),
        ],
      }),
      settings,
    );

    expect(answer).toContain('120.00 EUR');
    expect(answer).toContain('100.00 EUR');
    expect(answer).toContain('20.00 EUR (20%) more');
  });
});

describe('upcoming', () => {
  const due = [
    {
      name: 'Rent',
      when: '2026-08-15T00:00:00.000Z',
      amount: Number(toMicros(800)),
      currency: 'EUR',
    },
    {
      name: 'Gym',
      when: '2026-09-30T00:00:00.000Z',
      amount: Number(toMicros(30)),
      currency: 'EUR',
    },
  ];

  it('shows only what falls inside the window', () => {
    const answer = toolText(
      call({ tool: 'upcoming', days: 7 }),
      ledger({ due }),
      settings,
    );

    expect(answer).toContain('Rent');
    expect(answer).not.toContain('Gym');
  });

  it('says so when nothing is coming', () => {
    expect(
      toolText(call({ tool: 'upcoming', days: 1 }), ledger({ due }), settings),
    ).toContain('Nothing due');
  });
});

describe('the reports a model can ask for', () => {
  const rows = [
    row({
      type: 'income',
      amount: toMicros(1000),
      occurredAt: '2026-06-01T10:00:00.000Z',
    }),
    row({ amount: toMicros(-200), occurredAt: '2026-07-01T10:00:00.000Z' }),
  ];

  it('carries net worth forward month by month', () => {
    const answer = toolText(
      call({ tool: 'netWorth' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('2026-06: 1000.00 EUR');
    expect(answer).toContain('2026-07: 800.00 EUR');
  });

  it('separates money in from money out', () => {
    const answer = toolText(
      call({ tool: 'cashFlow' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('in 1000.00 EUR');
    expect(answer).toContain('out -200.00 EUR');
  });
});

describe('exchangeRate', () => {
  it('reads the rate it holds', () => {
    expect(
      toolText(
        call({ tool: 'exchangeRate', text: 'uah' }),
        ledger({ rates: { UAH: 48.5 } }),
        settings,
      ),
    ).toBe('1 EUR = 48.5000 UAH');
  });

  it('admits when it holds none', () => {
    expect(
      toolText(call({ tool: 'exchangeRate', text: 'JPY' }), ledger(), settings),
    ).toContain('No rate held');
  });

  it('says what it needs without a code', () => {
    expect(
      toolText(call({ tool: 'exchangeRate' }), ledger(), settings),
    ).toContain('needs a currency code');
  });
});

describe('accountBalances', () => {
  it('reports each account in its own money', () => {
    expect(
      toolText(
        call({ tool: 'accountBalances' }),
        ledger({
          accounts: [
            {
              name: 'Cash',
              currency: 'UAH',
              balance: Number(toMicros(305.52)),
            },
          ],
        }),
        settings,
      ),
    ).toContain('Cash: 305.52 UAH');
  });
});

describe('a change is proposed, never made', () => {
  const rows = [
    row({ itemsLine: 'Silpo' }),
    row({ itemsLine: 'Silpo' }),
    row({ itemsLine: 'Aroma' }),
  ];

  it('counts what a recategorise would touch', () => {
    const answer = toolText(
      call({ tool: 'categorise', text: 'silpo', category: 'Groceries' }),
      ledger({ rows }),
      settings,
    );

    expect(answer).toContain('2 transactions');
    expect(answer).toContain('Groceries');
    expect(answer).toContain('confirmation');
  });

  it('asks for what it is missing', () => {
    expect(
      toolText(
        call({ tool: 'categorise', text: 'silpo' }),
        ledger({ rows }),
        settings,
      ),
    ).toContain('needs a word to match and a category');
  });

  it('describes a budget rather than setting one', () => {
    const answer = toolText(
      call({ tool: 'setBudget', category: 'Groceries', amount: 400 }),
      ledger(),
      settings,
    );

    expect(answer).toContain('400.00 EUR');
    expect(answer).toContain('confirmation');
  });

  it('will not set a budget without an amount', () => {
    expect(
      toolText(
        call({ tool: 'setBudget', category: 'Groceries' }),
        ledger(),
        settings,
      ),
    ).toContain('needs a category and an amount');
  });
});

describe('what the assistant can point at', () => {
  it('names the transactions a search matched', () => {
    const rows = [
      row({ id: 'a', itemsLine: 'Pizza Day' }),
      row({ id: 'b', itemsLine: 'Silpo' }),
      row({ id: 'c', note: 'pizza night' }),
    ];

    const answer = runTool(call({ text: 'pizza' }), ledger({ rows }), settings);

    expect([...answer.cited].sort()).toEqual(['a', 'c']);
  });

  it('points at nothing when it was told to look for nothing', () => {
    const answer = runTool(call({}), ledger({ rows: [] }), settings);

    expect(answer.cited).toEqual([]);
  });

  it('points at nothing for a tool that reads no rows', () => {
    const answer = runTool(
      { ...call({}), tool: 'accountBalances' },
      ledger({ rows: [] }),
      settings,
    );

    expect(answer.cited).toEqual([]);
  });
});

describe('a ledger that did not fit', () => {
  it('the search says so rather than pretending it read everything', () => {
    const answer = runTool(
      call({ tool: 'searchTransactions', text: 'kava' }),
      ledger({ rows: [row({ itemsLine: 'Aroma Kava' })], capped: true }),
      settings,
    );

    expect(answer.text).toContain('Only the most recent');
  });

  it('a whole ledger says nothing of the sort', () => {
    const answer = runTool(
      call({ tool: 'searchTransactions', text: 'kava' }),
      ledger({ rows: [row({ itemsLine: 'Aroma Kava' })] }),
      settings,
    );

    expect(answer.text).not.toContain('Only the most recent');
  });
});

describe('listDrafts', () => {
  it('names the account of every waiting draft and cites it', () => {
    const answer = runTool(
      call({ tool: 'listDrafts' }),
      ledger({
        drafts: [row({ id: 'd1', itemsLine: 'Silpo', accountName: 'Mono' })],
      }),
      settings,
    );

    expect(answer.text).toContain('Mono');
    expect(answer.cited).toEqual(['d1']);
  });

  it('says so when nothing waits', () => {
    expect(toolText(call({ tool: 'listDrafts' }), ledger(), settings)).toBe(
      'No drafts.',
    );
  });
});

describe('walletFlow', () => {
  it('walks the balance back from today to the start of the period', () => {
    const text = toolText(
      call({
        tool: 'walletFlow',
        account: 'cash',
        from: '2026-08-01',
        to: '2026-08-31',
      }),
      ledger({
        accounts: [
          { id: 'a', name: 'Cash', currency: 'EUR', balance: toMicros(100) },
        ],
        rows: [
          row({ amount: toMicros(-20), occurredAt: '2026-09-02T10:00:00Z' }),
          row({ amount: toMicros(-30), occurredAt: '2026-08-10T10:00:00Z' }),
          row({
            type: 'income',
            amount: toMicros(50),
            occurredAt: '2026-08-05T10:00:00Z',
          }),
        ],
      }),
      settings,
    );

    expect(text).toContain('at the start 100.00 EUR');
    expect(text).toContain('came in 50.00 EUR');
    expect(text).toContain('went out 30.00 EUR');
    expect(text).toContain('at the end 120.00 EUR');
  });
});
