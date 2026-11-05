import { describe, expect, it } from 'bun:test';

import { toMicros } from '@/lib/money';
import type { FormState } from '@/features/transactions/domain/form-state';
import { emptyPart } from '@/features/transactions/domain/split';
import {
  checkSubmission,
  type SubmitInput,
} from '@/features/transactions/domain/submit-check';

const form = (overrides: Partial<FormState> = {}): FormState => ({
  type: 'expense',
  amount: '100',
  currency: 'UAH',
  occurredAt: '2026-03-01T10:00:00.000Z',
  accountId: 'acc',
  counterAccountId: null,
  categoryId: 'cat',
  itemsLine: ' Bread ',
  itemPrices: ['40'],
  note: '',
  counted: true,
  negative: false,
  rate: '',
  baseRate: '',
  received: '',
  fee: '',
  feeCurrency: '',
  status: 'accepted',
  ...overrides,
});

const input = (overrides: Partial<SubmitInput> = {}): SubmitInput => ({
  form: form(),
  splitting: false,
  parts: [],
  signedAmount: toMicros(-100),
  accountCurrency: 'USD',
  ...overrides,
});

const part = (key: string, amount: string, accountId: string | null) => ({
  ...emptyPart(key),
  amount,
  accountId,
  categoryId: 'cat',
});

const failureOf = (given: SubmitInput) => {
  const result = checkSubmission(given);
  return result.ok ? null : { field: result.field, key: result.key };
};

describe('checkSubmission', () => {
  it('accepts a complete expense and tidies its fields', () => {
    const result = checkSubmission(input());

    if (!result.ok) throw new Error(result.key);
    expect(result.itemsLine).toBe('Bread');
    expect(result.values.amount).toBe(toMicros(100));
    expect(result.values.categoryId).toBe('cat');
    expect(result.values.itemPrices).toEqual([toMicros(40)]);
    expect(result.chosen).toEqual([]);
  });

  it.each([
    [{ amount: '' }, 'amount', 'transactions.errors.amount'],
    [{ amount: '-5' }, 'amount', 'transactions.errors.amount'],
    [{ accountId: null }, 'accountId', 'transactions.errors.account'],
    [{ itemsLine: '   ' }, 'itemsLine', 'transactions.errors.item'],
    [{ categoryId: null }, 'categoryId', 'transactions.errors.category'],
  ] as const)('rejects %p', (overrides, field, key) => {
    expect(failureOf(input({ form: form(overrides) }))).toEqual({ field, key });
  });

  it('lets a transfer go without a category', () => {
    const result = checkSubmission(
      input({
        form: form({
          type: 'transfer',
          categoryId: null,
          counterAccountId: 'other',
        }),
      }),
    );

    expect(result.ok).toBe(true);
  });

  it.each([
    [null, 'transactions.errors.transferNeedsCounterAccount'],
    ['acc', 'transactions.errors.transferNeedsTwoAccounts'],
  ] as const)('maps a transfer to %p onto its message', (counter, key) => {
    expect(
      failureOf(
        input({ form: form({ type: 'transfer', counterAccountId: counter }) }),
      ),
    ).toEqual({ field: 'counterAccountId', key });
  });

  it('falls back to the amount message for a schema issue it does not name', () => {
    expect(failureOf(input({ form: form({ currency: 'EURO' }) }))).toEqual({
      field: 'currency',
      key: 'transactions.errors.amount',
    });
  });

  it('accepts a balanced split and takes the account from its parts', () => {
    const parts = [
      part('a', '60', 'acc'),
      part('b', '40', 'acc'),
      part('c', '', null),
    ];
    const result = checkSubmission(
      input({
        form: form({ accountId: null, categoryId: null }),
        splitting: true,
        parts,
      }),
    );

    if (!result.ok) throw new Error(result.key);
    expect(result.chosen.map((one) => one.key)).toEqual(['a', 'b']);
    expect(result.values.accountId).toBe('acc');
  });

  it('rejects a split with no account at all', () => {
    expect(
      failureOf(
        input({
          form: form({ accountId: null }),
          splitting: true,
          parts: [part('a', '100', null)],
        }),
      ),
    ).toEqual({ field: 'accountId', key: 'transactions.errors.account' });
  });

  it('rejects an unbalanced split, and an empty one for want of an account', () => {
    const split = (parts: ReturnType<typeof part>[]) =>
      failureOf(input({ splitting: true, parts }));

    expect(split([part('a', '60', 'acc')])).toEqual({
      field: 'amount',
      key: 'transactions.errors.split',
    });
    expect(split([])).toEqual({
      field: 'accountId',
      key: 'transactions.errors.account',
    });
  });

  it('rejects a balanced split with a part missing its account', () => {
    expect(
      failureOf(
        input({
          splitting: true,
          parts: [part('a', '60', 'acc'), part('b', '40', null)],
        }),
      ),
    ).toEqual({ field: 'accountId', key: 'transactions.errors.account' });
  });

  it('keeps the note, rates and fee in the draft', () => {
    const result = checkSubmission(
      input({
        form: form({
          note: 'lunch',
          rate: '41',
          fee: '2',
          feeCurrency: '',
        }),
      }),
    );

    if (!result.ok) throw new Error(result.key);
    expect(result.values.note).toBe('lunch');
    expect(result.values.rate).toBe(41);
  });
});
