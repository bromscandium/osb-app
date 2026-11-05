import { describe, expect, it } from 'bun:test';

import { emptyPart, leftoverOf } from '@/features/transactions/domain/split';

const form = { categoryId: 'food', accountId: 'cash', note: '' };

describe('a split that falls back to one part', () => {
  it('takes the category and account of the part that is left', () => {
    const left = { ...emptyPart('a'), categoryId: 'taxi', accountId: 'card' };

    expect(leftoverOf(form, left)).toEqual({
      categoryId: 'taxi',
      accountId: 'card',
      note: '',
    });
  });

  it('keeps what the form had when the part left is blank', () => {
    expect(leftoverOf(form, emptyPart('a'))).toEqual(form);
  });

  it('keeps the form when nothing is left', () => {
    expect(leftoverOf(form, undefined)).toEqual(form);
  });
});
