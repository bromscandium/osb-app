import { describe, expect, it } from 'bun:test';

import {
  bottomRow,
  dotsFor,
  DOTS_SHOWN,
  MAX_PIN,
  pressed,
  readyToSubmit,
} from '@/features/security/domain/keypad';

describe('pressed', () => {
  it('adds a digit', () => {
    expect(pressed('12', '3')).toBe('123');
  });

  it('takes one back', () => {
    expect(pressed('123', 'erase')).toBe('12');
    expect(pressed('', 'erase')).toBe('');
  });

  it('is not a digit at all when it is the sensor or the gap', () => {
    expect(pressed('12', 'biometrics')).toBe('12');
    expect(pressed('12', '')).toBe('12');
  });

  it('stops at the longest pin it will take', () => {
    const full = '1'.repeat(MAX_PIN);

    expect(pressed(full, '9')).toBe(full);
  });
});

describe('bottomRow', () => {
  it('offers the sensor when it is on', () => {
    expect(bottomRow(true)).toEqual(['biometrics', '0', 'erase']);
  });

  it('leaves the space empty rather than moving the zero', () => {
    expect(bottomRow(false)).toEqual(['', '0', 'erase']);
  });
});

describe('dotsFor', () => {
  it('draws one dot per digit of a known pin', () => {
    expect(dotsFor(2, 6)).toEqual({ shown: 6, filled: 2, overflowed: false });
  });

  it('fills them all and says no more', () => {
    expect(dotsFor(6, 6)).toEqual({ shown: 6, filled: 6, overflowed: false });
  });

  it('stops widening at the keypad and counts the rest', () => {
    const dots = dotsFor(12, 20);

    expect(dots.shown).toBe(DOTS_SHOWN);
    expect(dots.overflowed).toBe(true);
  });

  it('grows with the typing when the length is unknown', () => {
    expect(dotsFor(3, null).shown).toBe(3);
    expect(dotsFor(0, null).shown).toBe(1);
  });
});

describe('readyToSubmit', () => {
  it('waits for exactly the stored length', () => {
    expect(readyToSubmit('12345', 6)).toBe(false);
    expect(readyToSubmit('123456', 6)).toBe(true);
    expect(readyToSubmit('1234567', 6)).toBe(false);
  });

  it('never guesses when the length was never stored', () => {
    expect(readyToSubmit('123456', null)).toBe(false);
    expect(readyToSubmit('12345678', null)).toBe(false);
  });
});

describe('what the dots give away', () => {
  it('shows one dot per digit typed and no empty ones after', () => {
    const dots = dotsFor(4, null);

    expect(dots.shown).toBe(4);
    expect(dots.filled).toBe(4);
  });

  it('grows as the code is typed, so the length stays the typist’s', () => {
    const shown = [1, 2, 3, 4, 5].map((n) => dotsFor(n, null).shown);

    expect(shown).toEqual([1, 2, 3, 4, 5]);
  });

  it('stops growing once the row is full and counts the rest', () => {
    const dots = dotsFor(11, null);

    expect(dots.shown).toBe(8);
    expect(dots.overflowed).toBe(true);
  });
});
