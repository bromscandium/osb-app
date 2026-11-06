import { describe, expect, it } from 'bun:test';

import { toMicros } from '@/lib/money';
import type { EntryReply } from '@/features/ai/domain/entry';
import {
  editInitial,
  type EditedRow,
} from '@/features/transactions/domain/edit-initial';
import { withFilled } from '@/features/transactions/domain/form-fills';
import type { FormState } from '@/features/transactions/domain/form-state';
import { rowSubtitle } from '@/features/transactions/domain/row-text';
import type { TransactionRow } from '@/features/transactions/domain/grouping';

const form: FormState = {
  type: 'expense',
  amount: '',
  currency: 'UAH',
  occurredAt: '2026-03-01T10:00:00.000Z',
  accountId: 'held-account',
  counterAccountId: 'held-counter',
  categoryId: 'held-category',
  itemsLine: 'Held',
  itemPrices: ['1'],
  note: 'held note',
  counted: true,
  negative: false,
  rate: '9',
  baseRate: '',
  received: '8',
  fee: '',
  feeCurrency: '',
  status: 'accepted',
};

const reply = (overrides: Partial<EntryReply> = {}): EntryReply => ({
  type: 'income',
  amount: 12.5,
  currency: 'USD',
  payee: null,
  note: null,
  occurredAt: '2026-04-01T10:00:00.000Z',
  categoryId: null,
  accountId: null,
  counterAccountId: null,
  rate: null,
  received: null,
  parts: [],
  ...overrides,
});

describe('withFilled', () => {
  it('keeps what the reply leaves out', () => {
    expect(withFilled(form, reply())).toEqual({
      ...form,
      type: 'income',
      amount: '12.5',
      currency: 'USD',
      occurredAt: '2026-04-01T10:00:00.000Z',
    });
  });

  it('takes everything the reply carries', () => {
    expect(
      withFilled(
        form,
        reply({
          payee: 'Shop',
          note: 'n',
          categoryId: 'c',
          accountId: 'a',
          counterAccountId: 'b',
          rate: 41,
          received: 7,
          itemPrices: ['2', '3'],
        }),
      ),
    ).toMatchObject({
      itemsLine: 'Shop',
      note: 'n',
      categoryId: 'c',
      accountId: 'a',
      counterAccountId: 'b',
      rate: '41',
      received: '7',
      itemPrices: ['2', '3'],
    });
  });
});

const edited = (overrides: Partial<EditedRow> = {}): EditedRow => ({
  status: 'accepted',
  type: 'expense',
  amount: toMicros(-10),
  currency: 'USD',
  occurredAt: '2026-03-01T10:00:00.000Z',
  accountId: 'a',
  counterAccountId: null,
  categoryId: 'c',
  itemsLine: null,
  note: null,
  counted: true,
  fxRate: 1,
  accountAmount: null,
  counterAmount: null,
  ...overrides,
});

describe('editInitial', () => {
  it('fills a plain row with blanks where nothing is held', () => {
    const state = editInitial(
      edited(),
      [],
      { split: false, groupTotal: 0 },
      null,
    );

    expect(state).toMatchObject({
      amount: '10.00',
      itemsLine: '',
      note: '',
      negative: true,
      rate: '',
      baseRate: '',
      received: '',
      fee: '',
      feeCurrency: '',
      itemPrices: [],
    });
  });

  it('carries rates, received amount, prices and the fee', () => {
    const state = editInitial(
      edited({
        itemsLine: 'Bread',
        note: 'n',
        fxRate: 0.5,
        accountAmount: toMicros(-410),
        counterAmount: toMicros(7),
      }),
      [{ amount: toMicros(4) }, { amount: null }],
      { split: false, groupTotal: 0 },
      { fee: toMicros(2), feeCurrency: 'USD' },
    );

    expect(state).toMatchObject({
      itemsLine: 'Bread',
      note: 'n',
      rate: '41',
      baseRate: '0.5',
      received: '7',
      itemPrices: ['4', ''],
      fee: '2',
      feeCurrency: 'USD',
    });
  });

  it('shows the group total for a split and no rate for an equal charge', () => {
    const state = editInitial(
      edited({ amount: toMicros(5), accountAmount: toMicros(5) }),
      [],
      { split: true, groupTotal: toMicros(-30) },
      { fee: null, feeCurrency: null },
    );

    expect(state.amount).toBe('30.00');
    expect(state.negative).toBe(false);
    expect(state.rate).toBe('');
  });
});

describe('rowSubtitle', () => {
  const base: TransactionRow = {
    id: 't',
    type: 'expense',
    amount: 0,
    currency: 'UAH',
    fxRate: 1,
    occurredAt: '2026-03-01T10:00:00.000Z',
    note: null,
    accountName: 'Card',
    categoryName: 'Food',
    itemsLine: null,
  };

  it('shows where a transfer went', () => {
    expect(rowSubtitle({ ...base, type: 'transfer' }, 'Cash', false)).toBe(
      'Card → Cash',
    );
    expect(
      rowSubtitle(
        { ...base, type: 'transfer', accountName: null },
        'Cash',
        false,
      ),
    ).toBe(' → Cash');
  });

  it('lists the categories of a split', () => {
    expect(
      rowSubtitle({ ...base, splitCategories: ['Food', 'Home'] }, null, true),
    ).toBe('Food, Home');
    expect(rowSubtitle(base, null, true)).toBe('');
  });

  it('joins account and category otherwise', () => {
    expect(rowSubtitle({ ...base, type: 'transfer' }, null, false)).toBe(
      'Card · Food',
    );
    expect(rowSubtitle({ ...base, categoryName: null }, undefined, false)).toBe(
      'Card',
    );
  });
});
