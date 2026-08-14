import { describe, expect, it } from 'bun:test';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { runTool } from '@/features/ai/domain/tool-answers';
import type { ToolCall } from '@/features/ai/domain/tools';
import { toMicros } from '@/lib/money';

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
  payeeName: null,
  note: null,
  tagNames: [],
  ...overrides,
});

const settings = {
  baseCurrency: 'EUR',
  uncategorised: 'Other',
  today: '2026-08-13',
};

const call = (overrides: Partial<ToolCall>): ToolCall => ({
  tool: 'searchTransactions',
  text: null,
  account: null,
  from: null,
  to: null,
  ...overrides,
});

describe('searchTransactions', () => {
  const rows = [
    row({ payeeName: 'Pizza Day', amount: toMicros(-12) }),
    row({ payeeName: "Domino's", note: 'pizza night', amount: toMicros(-25) }),
    row({ payeeName: 'Silpo', amount: toMicros(-40) }),
  ];

  it('counts and totals what the word touches', () => {
    const answer = runTool(call({ text: 'pizza' }), rows, [], settings);

    expect(answer).toContain('Found 2');
    expect(answer).toContain('-37.00 EUR');
  });

  it('looks in the note as well as the payee', () => {
    expect(runTool(call({ text: 'night' }), rows, [], settings)).toContain(
      'Found 1',
    );
  });

  it('honours the period it was given', () => {
    const answer = runTool(
      call({ text: 'pizza', from: '2026-09-01' }),
      rows,
      [],
      settings,
    );

    expect(answer).toContain('Found 0');
  });

  it('says what it needs when it was given nothing to find', () => {
    expect(runTool(call({}), rows, [], settings)).toContain('needs a text');
  });
});

describe('spendingByCategory', () => {
  it('ranks categories largest first', () => {
    const answer = runTool(
      call({ tool: 'spendingByCategory' }),
      [
        row({ categoryName: 'Rent', amount: toMicros(-800) }),
        row({ categoryName: 'Food', amount: toMicros(-100) }),
      ],
      [],
      settings,
    );

    expect(answer.split('\n')[0]).toContain('Rent');
  });

  it('leaves income out of spending', () => {
    const answer = runTool(
      call({ tool: 'spendingByCategory' }),
      [row({ type: 'income', categoryName: 'Salary', amount: toMicros(900) })],
      [],
      settings,
    );

    expect(answer).toContain('No spending');
  });

  it('names what has no category', () => {
    const answer = runTool(
      call({ tool: 'spendingByCategory' }),
      [row({ categoryName: null })],
      [],
      settings,
    );

    expect(answer).toContain('Other');
  });
});

describe('accountBalances', () => {
  it('reports each account in its own money', () => {
    const answer = runTool(
      call({ tool: 'accountBalances' }),
      [],
      [{ name: 'Cash', currency: 'UAH', balance: Number(toMicros(305.52)) }],
      settings,
    );

    expect(answer).toContain('Cash: 305.52 UAH');
  });

  it('says so when there are none', () => {
    expect(runTool(call({ tool: 'accountBalances' }), [], [], settings)).toBe(
      'No accounts.',
    );
  });
});

describe('one account at a time', () => {
  const rows = [
    row({
      payeeName: 'Pizza Day',
      accountName: 'Monobank',
      amount: toMicros(-12),
    }),
    row({ payeeName: 'Pizza Hut', accountName: 'Cash', amount: toMicros(-30) }),
  ];

  it('searches only the account it was given', () => {
    const answer = runTool(
      call({ text: 'pizza', account: 'mono' }),
      rows,
      [],
      settings,
    );

    expect(answer).toContain('Found 1');
    expect(answer).toContain('-12.00 EUR');
  });

  it('totals a category on one account only', () => {
    const answer = runTool(
      call({ tool: 'spendingByCategory', account: 'Cash' }),
      rows,
      [],
      settings,
    );

    expect(answer).toContain('30.00');
  });

  it('ranks the accounts against each other', () => {
    const answer = runTool(
      call({ tool: 'spendingByAccount' }),
      rows,
      [],
      settings,
    );

    expect(answer.split('\n')[0]).toContain('Cash');
    expect(answer).toContain('Monobank');
  });
});
