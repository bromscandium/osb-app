import { describe, expect, it } from 'bun:test';

import { answerSystem } from '@/features/ai/domain/answer';
import { AUTO_RULE } from '@/features/ai/domain/chat';
import { entrySystem, type EntryReply } from '@/features/ai/domain/entry';
import { dueRowsOf, editParamsOf } from '@/features/ai/domain/panel';
import { writeRule } from '@/features/ai/domain/permission';
import { systemFor, userFor } from '@/features/ai/domain/prompt';

const draft: EntryReply = {
  type: 'expense',
  amount: 12.5,
  currency: 'UAH',
  payee: null,
  note: null,
  occurredAt: '2026-03-01T10:00:00.000Z',
  categoryId: null,
  accountId: null,
  counterAccountId: null,
  rate: null,
  received: null,
  parts: [],
};

describe('editParamsOf', () => {
  it('turns empty fields into empty strings', () => {
    expect(editParamsOf(draft)).toEqual({
      type: 'expense',
      amount: '12.5',
      currency: 'UAH',
      payee: '',
      note: '',
      occurredAt: '2026-03-01T10:00:00.000Z',
      accountId: '',
      counterAccountId: '',
      categoryId: '',
      rate: '',
      received: '',
      parts: '[]',
    });
  });

  it('carries every filled field', () => {
    const part = {
      amount: 2,
      income: false,
      categoryId: 'c',
      accountId: null,
      note: null,
    };

    expect(
      editParamsOf({
        ...draft,
        type: 'transfer',
        payee: 'Silpo',
        note: 'weekly',
        accountId: 'a',
        counterAccountId: 'b',
        categoryId: 'c',
        rate: 41,
        received: 100,
        parts: [part],
      }),
    ).toMatchObject({
      type: 'transfer',
      payee: 'Silpo',
      note: 'weekly',
      accountId: 'a',
      counterAccountId: 'b',
      categoryId: 'c',
      rate: '41',
      received: '100',
      parts: JSON.stringify([part]),
    });
  });

  it('uses a lone note as the payee', () => {
    expect(editParamsOf({ ...draft, note: 'coffee' })).toMatchObject({
      payee: 'coffee',
      note: '',
    });
    expect(editParamsOf({ ...draft, payee: 'Cafe' })).toMatchObject({
      payee: 'Cafe',
      note: '',
    });
  });
});

describe('dueRowsOf', () => {
  it('lists only scheduled entries, filling gaps from the frequency and base', () => {
    expect(
      dueRowsOf(
        [
          {
            id: 'r',
            template: { note: 'Rent', amount: -500, currency: 'EUR' },
            frequency: 'monthly',
            nextRunAt: '2026-04-01',
          },
          {
            id: 'r',
            template: {},
            frequency: 'weekly',
            nextRunAt: '2026-03-08',
          },
          {
            id: 'r',
            template: { note: 'Gone' },
            frequency: 'daily',
            nextRunAt: null,
          },
        ],
        'UAH',
      ),
    ).toEqual([
      { name: 'Rent', when: '2026-04-01', amount: -500, currency: 'EUR' },
      { name: 'weekly', when: '2026-03-08', amount: 0, currency: 'UAH' },
    ]);
  });
});

describe('systemFor', () => {
  const context = {
    today: '2026-03-01',
    baseCurrency: 'UAH',
    language: 'en',
    categories: [],
    accounts: [],
  };

  const asking = (mode: 'auto' | 'read' | 'write') =>
    systemFor({ mode, context, question: 'q' });

  it('adds the auto rule only in auto mode', () => {
    expect(asking('auto')).toContain(AUTO_RULE);
    expect(asking('read')).not.toContain(AUTO_RULE);
    expect(asking('write')).not.toContain(AUTO_RULE);
  });

  it('adds the write refusal only in read mode', () => {
    expect(asking('read')).toContain(writeRule());
    expect(asking('auto')).not.toContain(writeRule());
  });

  it('sends the ledger names unless reading and the digest unless writing', () => {
    const names = entrySystem(context);
    const digest = answerSystem(context);

    expect(asking('write')).toContain(names);
    expect(asking('write')).not.toContain(digest);
    expect(asking('read')).toContain(digest);
    expect(asking('read')).not.toContain(names);
    expect(asking('auto')).toContain(names);
    expect(asking('auto')).toContain(digest);
  });

  it('puts earlier turns before the question', () => {
    expect(userFor({ mode: 'auto', context, question: 'now?' })).toBe('now?');
    expect(
      userFor({
        mode: 'auto',
        context,
        question: 'now?',
        history: [{ from: 'you', text: 'before' }],
      }).endsWith('\n\nnow?'),
    ).toBe(true);
  });
});
