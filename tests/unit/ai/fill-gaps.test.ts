import { describe, expect, it } from 'bun:test';

import { fillGaps } from '@/features/ai/domain/fill-gaps';
import type { EntryReply } from '@/features/ai/domain/entry';

const draft = (over: Partial<EntryReply> = {}): EntryReply => ({
  type: 'expense',
  amount: 50,
  currency: 'UAH',
  payee: 'Pizza',
  note: null,
  occurredAt: '2026-08-19T09:00:00.000Z',
  categoryId: null,
  accountId: null,
  counterAccountId: null,
  rate: null,
  received: null,
  parts: [],
  ...over,
});

const last = { accountId: 'acc-1', categoryId: 'cat-1' };
const both = { account: true, category: true };

describe('fillGaps', () => {
  it('takes the account and category of the last transaction', () => {
    const filled = fillGaps(draft(), last, both);

    expect(filled.accountId).toBe('acc-1');
    expect(filled.categoryId).toBe('cat-1');
  });

  it('never overwrites what the assistant already chose', () => {
    const filled = fillGaps(
      draft({ accountId: 'acc-9', categoryId: 'cat-9' }),
      last,
      both,
    );

    expect(filled.accountId).toBe('acc-9');
    expect(filled.categoryId).toBe('cat-9');
  });

  it('fills only what the person asked for', () => {
    const filled = fillGaps(draft(), last, { account: true, category: false });

    expect(filled.accountId).toBe('acc-1');
    expect(filled.categoryId).toBeNull();
  });

  it('leaves a transfer and a split alone', () => {
    expect(
      fillGaps(draft({ type: 'transfer' }), last, both).accountId,
    ).toBeNull();
    expect(
      fillGaps(
        draft({
          parts: [
            {
              amount: 20,
              income: false,
              categoryId: 'cat-2',
              accountId: null,
              note: null,
            },
            {
              amount: 30,
              income: false,
              categoryId: 'cat-3',
              accountId: null,
              note: null,
            },
          ],
        }),
        last,
        both,
      ).categoryId,
    ).toBeNull();
  });

  it('has nothing to take when there is no last transaction', () => {
    expect(fillGaps(draft(), null, both).accountId).toBeNull();
  });
});
