import { describe, expect, it } from 'bun:test';

import {
  entrySystem,
  missingIn,
  readEntryReply,
  stripFence,
  type EntryContext,
  type EntryReply,
} from '@/features/ai/domain/entry';

const context: EntryContext = {
  today: '2026-08-14T09:00:00.000Z',
  baseCurrency: 'UAH',
  language: 'uk',
  categories: [
    { id: 'cat-food', name: 'Food' },
    { id: 'cat-fun', name: 'Fun' },
  ],
  accounts: [
    { id: 'acc-1', name: 'Cash (UAH)' },
    { id: 'acc-2', name: 'Revolut (EUR)' },
  ],
};

describe('entrySystem', () => {
  it('hands the model the ids it is allowed to use', () => {
    const prompt = entrySystem(context);

    expect(prompt).toContain('cat-food');
    expect(prompt).toContain('acc-1');
    expect(prompt).toContain('UAH');
    expect(prompt).toContain('2026-08-14T09:00:00.000Z');
  });
});

describe('stripFence', () => {
  it('takes the object out of a code fence', () => {
    expect(stripFence('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(stripFence('```\n{"a":1}\n```')).toBe('{"a":1}');
  });

  it('takes the object out of surrounding prose', () => {
    expect(stripFence('Here you go: {"a":1} — hope that helps')).toBe(
      '{"a":1}',
    );
  });

  it('leaves a bare object alone', () => {
    expect(stripFence('{"a":1}')).toBe('{"a":1}');
  });
});

describe('readEntryReply', () => {
  const said = (over: Record<string, unknown> = {}) =>
    JSON.stringify({
      type: 'expense',
      amount: 45,
      currency: 'UAH',
      payee: 'Corner cafe',
      note: null,
      occurredAt: '2026-08-13T18:00:00.000Z',
      categoryId: 'cat-food',
      accountId: 'acc-1',
      ...over,
    });

  it('reads a well-formed answer', () => {
    const reply = readEntryReply(said(), context);

    expect(reply?.amount).toBe(45);
    expect(reply?.type).toBe('expense');
    expect(reply?.categoryId).toBe('cat-food');
    expect(reply?.payee).toBe('Corner cafe');
  });

  it('reads an answer wrapped in a fence', () => {
    expect(
      readEntryReply(`\`\`\`json\n${said()}\n\`\`\``, context)?.amount,
    ).toBe(45);
  });

  it('drops an id the model invented rather than passing it on', () => {
    const reply = readEntryReply(
      said({ categoryId: 'cat-imaginary', accountId: 'acc-nope' }),
      context,
    );

    expect(reply?.categoryId).toBeNull();
    expect(reply?.accountId).toBeNull();
  });

  it('takes a zero and refuses anything below it', () => {
    expect(readEntryReply(said({ amount: 0 }), context)?.amount).toBe(0);
    expect(readEntryReply(said({ amount: -5 }), context)).toBeNull();
    expect(readEntryReply(said({ amount: 'lots' }), context)).toBeNull();
  });

  it('falls back to the base currency rather than inventing one', () => {
    expect(
      readEntryReply(said({ currency: 'moneys' }), context)?.currency,
    ).toBe('UAH');
    expect(readEntryReply(said({ currency: null }), context)?.currency).toBe(
      'UAH',
    );
  });

  it('falls back to today when the date makes no sense', () => {
    expect(
      readEntryReply(said({ occurredAt: 'yesterday' }), context)?.occurredAt,
    ).toBe(context.today);
  });

  it('treats anything but income as a spend', () => {
    expect(readEntryReply(said({ type: 'refund' }), context)?.type).toBe(
      'expense',
    );
    expect(readEntryReply(said({ type: 'income' }), context)?.type).toBe(
      'income',
    );
  });

  it('refuses an answer that is not an object at all', () => {
    expect(readEntryReply('sorry, I cannot help', context)).toBeNull();
    expect(readEntryReply('[1,2,3]', context)).toBeNull();
    expect(readEntryReply('', context)).toBeNull();
  });
});

describe('a transfer between two accounts', () => {
  const moved = (over: Record<string, unknown> = {}) =>
    JSON.stringify({
      type: 'transfer',
      amount: 100,
      currency: 'EUR',
      payee: null,
      note: null,
      occurredAt: '2026-08-13T18:00:00.000Z',
      categoryId: null,
      accountId: 'acc-2',
      counterAccountId: 'acc-1',
      ...over,
    });

  it('keeps both sides and drops the category', () => {
    const reply = readEntryReply(moved({ categoryId: 'cat-food' }), context);

    expect(reply?.type).toBe('transfer');
    expect(reply?.accountId).toBe('acc-2');
    expect(reply?.counterAccountId).toBe('acc-1');
    expect(reply?.categoryId).toBeNull();
  });

  it('is a transfer whenever the other side is named, whatever the type says', () => {
    expect(readEntryReply(moved({ type: 'expense' }), context)?.type).toBe(
      'transfer',
    );
  });

  it('is not a transfer when the other side is an id nobody knows', () => {
    const reply = readEntryReply(
      moved({ type: 'expense', counterAccountId: 'acc-nope' }),
      context,
    );

    expect(reply?.type).toBe('expense');
    expect(reply?.counterAccountId).toBeNull();
  });

  it('takes a rate and a received sum when the sentence gave them', () => {
    const reply = readEntryReply(
      moved({ rate: 47.2, received: 4720 }),
      context,
    );

    expect(reply?.rate).toBe(47.2);
    expect(reply?.received).toBe(4720);
  });

  it('leaves the rate alone when it is nonsense', () => {
    const reply = readEntryReply(moved({ rate: 0, received: 'soon' }), context);

    expect(reply?.rate).toBeNull();
    expect(reply?.received).toBeNull();
  });
});

describe('a payment split across categories', () => {
  const shared = JSON.stringify({
    type: 'expense',
    amount: 100,
    currency: 'UAH',
    payee: 'Silpo',
    occurredAt: '2026-08-13T18:00:00.000Z',
    accountId: 'acc-1',
    parts: [
      { amount: 60, categoryId: 'cat-food', income: false, note: 'food' },
      { amount: 40, categoryId: 'cat-fun', income: false },
      { amount: 0, categoryId: 'cat-fun' },
      { categoryId: 'cat-fun' },
      'nonsense',
    ],
  });

  it('keeps the parts it can read and drops the rest', () => {
    const reply = readEntryReply(shared, context);

    expect(reply?.parts).toHaveLength(2);
    expect(reply?.parts[0]).toEqual({
      amount: 60,
      income: false,
      categoryId: 'cat-food',
      accountId: null,
      note: 'food',
    });
  });

  it('leaves parts empty for an ordinary transaction', () => {
    const plain = JSON.stringify({
      type: 'expense',
      amount: 45,
      currency: 'UAH',
      occurredAt: '2026-08-13T18:00:00.000Z',
      accountId: 'acc-1',
    });

    expect(readEntryReply(plain, context)?.parts).toEqual([]);
  });
});

describe('the item a transaction is called', () => {
  const one = (over: Record<string, unknown>) =>
    JSON.stringify({
      type: 'expense',
      amount: 50,
      currency: 'UAH',
      occurredAt: '2026-08-13T18:00:00.000Z',
      accountId: 'acc-1',
      ...over,
    });

  it('takes the note as the item when the model left payee empty', () => {
    const reply = readEntryReply(one({ payee: null, note: 'pizza' }), context);

    expect(reply?.payee).toBe('pizza');
    expect(reply?.note).toBeNull();
  });

  it('keeps both when the model filled both', () => {
    const reply = readEntryReply(
      one({ payee: 'Silpo', note: 'with a friend' }),
      context,
    );

    expect(reply?.payee).toBe('Silpo');
    expect(reply?.note).toBe('with a friend');
  });
});

describe('missingIn', () => {
  const reply = (patch: Partial<EntryReply> = {}): EntryReply => ({
    type: 'expense',
    amount: 100,
    currency: 'UAH',
    payee: null,
    note: null,
    occurredAt: '2026-08-14T09:00:00.000Z',
    categoryId: 'cat-food',
    accountId: 'acc-1',
    counterAccountId: null,
    rate: null,
    received: null,
    parts: [],
    ...patch,
  });

  const part = (accountId: string | null) => ({
    amount: 50,
    income: false,
    categoryId: 'cat-food',
    accountId,
    note: null,
  });

  it('asks for nothing when an expense is complete', () => {
    expect(missingIn(reply())).toEqual([]);
  });

  it('asks for the account and the category an expense lacks', () => {
    expect(missingIn(reply({ accountId: null, categoryId: null }))).toEqual([
      'transactions.account',
      'transactions.category',
    ]);
  });

  it('asks a transfer for its other account and never for a category', () => {
    expect(missingIn(reply({ type: 'transfer', categoryId: null }))).toEqual([
      'transactions.counterAccount',
    ]);
  });

  it('takes the accounts from the parts when every part holds one', () => {
    expect(
      missingIn(
        reply({ accountId: null, categoryId: null, parts: [part('acc-1')] }),
      ),
    ).toEqual([]);
  });

  it('still asks for the account when a part holds none', () => {
    expect(
      missingIn(
        reply({
          accountId: null,
          parts: [part('acc-1'), part(null)],
        }),
      ),
    ).toEqual(['transactions.account']);
  });
});
