import { describe, expect, it } from 'bun:test';

import {
  amountOf,
  correctionDraft,
  deltaOf,
  isWorthWriting,
  openingMoved,
  targetForOpening,
} from '@/features/accounts/domain/correction';

const OPENING = 240.5;
const MOVEMENT = 1000;

const draft = () => correctionDraft('a', 'UAH', OPENING, MOVEMENT);

describe('the balances of an account', () => {
  it('opens on what the account holds, split into its two parts', () => {
    expect(draft().opening).toBe('240.5');
    expect(draft().target).toBe('1240.5');
  });

  it('carries a changed opening balance through to the actual one', () => {
    expect(targetForOpening('500', MOVEMENT)).toBe('1500');
  });

  it('lets the calculator do the arithmetic', () => {
    expect(targetForOpening('200+300', MOVEMENT)).toBe('1500');
    expect(amountOf('(50+30)*0.9')).toBe(72);
  });

  it('says nothing when a field is empty or nonsense', () => {
    expect(targetForOpening('', MOVEMENT)).toBeNull();
    expect(amountOf('  ')).toBeNull();
    expect(amountOf('abc')).toBeNull();
  });
});

describe('what an untouched form is worth writing', () => {
  it('nothing at all', () => {
    expect(isWorthWriting(draft(), OPENING, MOVEMENT)).toBe(false);
    expect(openingMoved(draft(), OPENING)).toBeNull();
    expect(deltaOf(draft(), MOVEMENT)).toBeNull();
  });
});

describe('a moved opening balance', () => {
  it('is written to the account, and leaves no correction behind', () => {
    const moved = { ...draft(), opening: '500', target: '1500' };

    expect(openingMoved(moved, OPENING)).toBe(500);
    expect(deltaOf(moved, MOVEMENT)).toBeNull();
    expect(isWorthWriting(moved, OPENING, MOVEMENT)).toBe(true);
  });
});

describe('a corrected actual balance', () => {
  it('becomes the difference from what the ledger already says', () => {
    const corrected = { ...draft(), target: '1500' };

    expect(deltaOf(corrected, MOVEMENT)).toBe(259.5);
    expect(openingMoved(corrected, OPENING)).toBeNull();
  });

  it('reads a difference that is owed, not held', () => {
    expect(deltaOf({ ...draft(), target: '1000' }, MOVEMENT)).toBe(-240.5);
  });

  it('notices a difference of a single penny', () => {
    expect(deltaOf({ ...draft(), target: '1240.51' }, MOVEMENT)).toBe(0.01);
    expect(deltaOf({ ...draft(), target: '1240.49' }, MOVEMENT)).toBe(-0.01);
  });
});

describe('a correction that only leaves the statistics', () => {
  it('is worth writing even though the figures did not move', () => {
    const quiet = { ...draft(), id: 'c1', counted: false };

    expect(openingMoved(quiet, OPENING)).toBeNull();
    expect(deltaOf(quiet, MOVEMENT)).toBeNull();
    expect(isWorthWriting(quiet, OPENING, MOVEMENT, true)).toBe(true);
  });

  it('is not worth writing when the flag is what it already was', () => {
    const quiet = { ...draft(), counted: false };

    expect(isWorthWriting(quiet, OPENING, MOVEMENT, false)).toBe(false);
  });
});

describe('an existing correction whose amount has not moved', () => {
  it('still reports no delta, so the flag must be written on its own', () => {
    const quiet = { ...draft(), id: 'c1', counted: false };

    expect(deltaOf(quiet, MOVEMENT)).toBeNull();
    expect(isWorthWriting(quiet, OPENING, MOVEMENT, true)).toBe(true);
  });
});
