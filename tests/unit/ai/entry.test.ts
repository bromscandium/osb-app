import { describe, expect, it } from 'bun:test';

import {
  entrySystem,
  readEntryReply,
  stripFence,
  type EntryContext,
} from '@/features/ai/domain/entry';

const context: EntryContext = {
  today: '2026-08-14T09:00:00.000Z',
  baseCurrency: 'UAH',
  language: 'uk',
  categories: [
    { id: 'cat-food', name: 'Food' },
    { id: 'cat-fun', name: 'Fun' },
  ],
  accounts: [{ id: 'acc-1', name: 'Cash (UAH)' }],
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

  it('refuses an amount that is not a positive number', () => {
    expect(readEntryReply(said({ amount: 0 }), context)).toBeNull();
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
