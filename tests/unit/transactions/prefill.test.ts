import { describe, expect, it } from 'bun:test';

import { readPrefill } from '@/features/transactions/domain/prefill';

describe('parts carried from the assistant', () => {
  it('reads the ones it can and drops the rest', () => {
    const parts = readPrefill({
      parts: JSON.stringify([
        { amount: '60', categoryId: 'cat-1', income: false, note: 'food' },
        { amount: 40, categoryId: 'cat-2', income: true },
        { amount: 'soon', categoryId: 'cat-3' },
        'nonsense',
      ]),
    }).parts;

    expect(parts).toHaveLength(2);
    expect(parts[0]).toEqual({
      amount: '60',
      income: false,
      categoryId: 'cat-1',
      accountId: null,
      note: 'food',
    });
    expect(parts[1]?.income).toBe(true);
  });

  it('has none when nothing was passed or the text is not a list', () => {
    expect(readPrefill({}).parts).toEqual([]);
    expect(readPrefill({ parts: 'nope' }).parts).toEqual([]);
    expect(readPrefill({ parts: '{"a":1}' }).parts).toEqual([]);
  });
});
