import { describe, expect, it } from 'bun:test';

import { sameParts, sameValues } from '@/features/transactions/domain/dirty';
import { emptyPart } from '@/features/transactions/domain/split';

describe('telling a touched form from an untouched one', () => {
  it('sees no change when every value still matches', () => {
    expect(
      sameValues({ amount: '10', note: '' }, { amount: '10', note: '' }),
    ).toBe(true);
  });

  it('sees a change in any single value', () => {
    expect(sameValues({ amount: '10' }, { amount: '11' })).toBe(false);
  });

  it('tells null apart from an empty string', () => {
    expect(
      sameValues<{ categoryId: string | null }>(
        { categoryId: null },
        { categoryId: '' },
      ),
    ).toBe(false);
  });
});

describe('telling touched split parts from untouched ones', () => {
  const part = (over: Partial<ReturnType<typeof emptyPart>> = {}) => ({
    ...emptyPart('one'),
    ...over,
  });

  it('ignores the key, which is generated fresh every time', () => {
    expect(sameParts([part()], [{ ...part(), key: 'another' }])).toBe(true);
  });

  it('sees an edited amount', () => {
    expect(sameParts([part()], [part({ amount: '5' })])).toBe(false);
  });

  it('sees a part added or removed', () => {
    expect(sameParts([part()], [part(), part()])).toBe(false);
  });
});
