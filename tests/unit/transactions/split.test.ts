import { describe, expect, it } from 'bun:test';

import {
  emptyPart,
  isBalanced,
  partSigned,
  remainder,
  splitTotal,
  usableParts,
  type SplitPart,
} from '@/features/transactions/domain/split';
import { fromMicros, toMicros } from '@/lib/money';

const part = (amount: string, income = false): SplitPart => ({
  ...emptyPart(amount + String(income), income),
  amount,
});

describe('splitting a transaction into parts', () => {
  it('spends what a part holds and takes in what a plus part holds', () => {
    expect(fromMicros(partSigned(part('10')))).toBe(-10);
    expect(fromMicros(partSigned(part('10', true)))).toBe(10);
  });

  it('adds the parts up with their signs', () => {
    expect(fromMicros(splitTotal([part('100'), part('20', true)]))).toBe(-80);
  });

  it('has nothing left when the parts make up the transaction', () => {
    const total = toMicros(-80);
    const parts = [part('100'), part('20', true)];

    expect(fromMicros(remainder(total, parts))).toBe(0);
    expect(isBalanced(total, parts)).toBe(true);
  });

  it('says what is left when they do not', () => {
    const parts = [part('30')];

    expect(fromMicros(remainder(toMicros(-50), parts))).toBe(-20);
    expect(isBalanced(toMicros(-50), parts)).toBe(false);
  });

  it('balances an income the other way round', () => {
    const parts = [part('40', true), part('10')];

    expect(isBalanced(toMicros(30), parts)).toBe(true);
  });

  it('ignores a part with nothing in it', () => {
    expect(usableParts([part('0'), part('5')])).toHaveLength(1);
  });

  it('starts a part on the side the transaction is on', () => {
    expect(emptyPart('a').income).toBe(false);
    expect(emptyPart('a', true).income).toBe(true);
  });
});
