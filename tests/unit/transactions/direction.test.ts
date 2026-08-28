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

describe('a correction that moves the balance one way or the other', () => {
  it('reads as income when it adds and expense when it takes away', () => {
    expect(directionOf('correction', 1200).tone).toBe('income');
    expect(directionOf('correction', -1200).tone).toBe('expense');
    expect(directionOf('opening', 500).tone).toBe('income');
  });

  it('keeps its own icon either way', () => {
    expect(directionOf('correction', 1200).icon).toBe('Scale');
    expect(directionOf('correction', -1200).icon).toBe('Scale');
  });

  it('stays muted when it moves nothing', () => {
    expect(directionOf('correction').tone).toBe('muted');
    expect(directionOf('correction', 0).tone).toBe('muted');
  });

  it('lets the sign speak for the ordinary kinds too', () => {
    expect(directionOf('expense', 900).tone).toBe('income');
    expect(directionOf('income', -900).tone).toBe('expense');
  });
});

describe('when the sign disagrees with the type', () => {
  it('reads a positive expense as money coming in', () => {
    expect(directionOf('expense', 100)).toEqual({
      icon: 'ArrowUpRight',
      tone: 'income',
    });
  });

  it('reads a negative income as money going out', () => {
    expect(directionOf('income', -100)).toEqual({
      icon: 'ArrowDownLeft',
      tone: 'expense',
    });
  });

  it('leaves a transfer alone whichever way it points', () => {
    expect(directionOf('transfer', 100).tone).toBe('transfer');
    expect(directionOf('transfer', -100).tone).toBe('transfer');
  });

  it('keeps its own icon for a correction, and takes its tone from the sign', () => {
    expect(directionOf('correction', 100)).toEqual({
      icon: 'Scale',
      tone: 'income',
    });
  });

  it('falls back to the type when there is nothing to read', () => {
    expect(directionOf('expense', 0).tone).toBe('expense');
  });
});
