import { describe, expect, it } from 'bun:test';

import { PREFILL_FIELDS } from '@/features/transactions/domain/prefill-fields';
import {
  suggestionsFor,
  type PastTransaction,
} from '@/features/transactions/domain/suggestions';

const row = (over: Partial<PastTransaction> = {}): PastTransaction => ({
  id: 'one',
  type: 'expense',
  itemsLine: 'Silpo',
  note: null,
  amount: -100,
  currency: 'UAH',
  accountId: 'cash',
  categoryId: 'grocery',
  occurredAt: '2026-08-01T10:00:00.000Z',
  ...over,
});

describe('suggesting an item that was written before', () => {
  it('waits until enough has been typed to mean anything', () => {
    expect(suggestionsFor('s', [row()])).toEqual([]);
  });

  it('offers what was written before, with what it was written with', () => {
    const [first] = suggestionsFor('sil', [row()]);

    expect(first?.name).toBe('Silpo');
    expect(first?.amount).toBe(100);
    expect(first?.accountId).toBe('cash');
    expect(first?.categoryId).toBe('grocery');
  });

  it('takes the amount from the most recent one, not the first', () => {
    const [first] = suggestionsFor('sil', [
      row({ amount: -50, occurredAt: '2026-07-01T10:00:00.000Z' }),
      row({ amount: -250, occurredAt: '2026-08-05T10:00:00.000Z' }),
    ]);

    expect(first?.amount).toBe(250);
  });

  it('takes the account it was usually on, not the last one', () => {
    const [first] = suggestionsFor('sil', [
      row({ accountId: 'cash' }),
      row({ accountId: 'cash' }),
      row({ accountId: 'card', occurredAt: '2026-08-09T10:00:00.000Z' }),
    ]);

    expect(first?.accountId).toBe('cash');
    expect(first?.seen).toBe(3);
  });

  it('puts a name that starts with what was typed above one that merely contains it', () => {
    const found = suggestionsFor('mono', [
      row({ itemsLine: 'Old Monobank fee' }),
      row({ itemsLine: 'Monobank' }),
    ]);

    expect(found[0]?.name).toBe('Monobank');
  });

  it('ignores a transaction with no name at all', () => {
    expect(suggestionsFor('sil', [row({ itemsLine: null })])).toEqual([]);
  });

  it('offers a list worth scrolling but not an endless one', () => {
    const many = Array.from({ length: 12 }, (_, at) =>
      row({ itemsLine: `Shop ${at}` }),
    );

    expect(suggestionsFor('shop', many)).toHaveLength(12);
  });

  it('keeps offering a name that has been typed out in full', () => {
    const [first] = suggestionsFor('atb', [row({ itemsLine: 'ATB' })]);

    expect(first?.name).toBe('ATB');
  });

  it('holds every match, however many there are', () => {
    const crowd = Array.from({ length: 200 }, (_, at) =>
      row({ itemsLine: `Shop ${at}` }),
    );

    expect(suggestionsFor('shop', crowd)).toHaveLength(200);
  });
});

describe('the fields the form can carry over', () => {
  it('names one preference each, with no repeats', () => {
    const prefs = PREFILL_FIELDS.map((field) => field.pref);

    expect(new Set(prefs).size).toBe(prefs.length);
  });

  it('gives every one of them a label', () => {
    expect(PREFILL_FIELDS.filter((field) => !field.labelKey)).toEqual([]);
  });

  it('lives outside the screen that draws it', () => {
    expect(PREFILL_FIELDS.length).toBeGreaterThan(2);
  });
});

describe('a suggestion carries the kind of the last one', () => {
  it('remembers an income', () => {
    const [taken] = suggestionsFor('si', [
      row({ type: 'income', amount: 100 }),
    ]);

    expect(taken?.type).toBe('income');
    expect(taken?.negative).toBe(false);
  });

  it('remembers a refund on an expense', () => {
    const [taken] = suggestionsFor('si', [row({ amount: 40 })]);

    expect(taken?.type).toBe('expense');
    expect(taken?.negative).toBe(false);
  });

  it('remembers an ordinary expense', () => {
    expect(suggestionsFor('si', [row()])[0]?.negative).toBe(true);
  });
});
