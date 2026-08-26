import { describe, expect, it } from 'bun:test';

import {
  directionOf,
  directionOfTotal,
  isNamedByType,
} from '@/features/transactions/domain/direction';
import { transactionTypes } from '@/lib/db/schema/transactions';

describe('directionOf', () => {
  it('points money out of the account for an expense', () => {
    expect(directionOf('expense')).toEqual({
      icon: 'ArrowDownLeft',
      tone: 'expense',
    });
  });

  it('points money in for income', () => {
    expect(directionOf('income')).toEqual({
      icon: 'ArrowUpRight',
      tone: 'income',
    });
  });

  it('points both ways for a transfer', () => {
    expect(directionOf('transfer')).toEqual({
      icon: 'ArrowLeftRight',
      tone: 'transfer',
    });
  });

  it('gives an opening balance no direction to speak of', () => {
    expect(directionOf('opening').tone).toBe('muted');
  });

  it('answers for every type there is', () => {
    for (const type of transactionTypes) {
      expect(directionOf(type).icon).toBeTruthy();
    }
  });

  it('tells an expense apart from income without using colour', () => {
    expect(directionOf('expense').icon).not.toBe(directionOf('income').icon);
  });
});

describe('directionOfTotal', () => {
  it('points a day that spent more than it took in downwards', () => {
    expect(directionOfTotal(-2105).icon).toBe('ArrowDownLeft');
  });

  it('points a day that came out ahead upwards', () => {
    expect(directionOfTotal(3000).icon).toBe('ArrowUpRight');
  });

  it('gives a day that broke even no direction', () => {
    expect(directionOfTotal(0).tone).toBe('muted');
  });
});

describe('a transaction that has only its type to go by', () => {
  it('names a correction and an opening balance', () => {
    expect(isNamedByType('correction')).toBe(true);
    expect(isNamedByType('opening')).toBe(true);
  });

  it('leaves the ordinary kinds to their payee or category', () => {
    expect(isNamedByType('expense')).toBe(false);
    expect(isNamedByType('income')).toBe(false);
    expect(isNamedByType('transfer')).toBe(false);
  });
});
