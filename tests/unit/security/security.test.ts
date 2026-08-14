import { describe, expect, it } from 'bun:test';

import {
  MIN_PASSWORD_LENGTH,
  MIN_PIN_LENGTH,
  minimumLength,
  validateSecret,
  backoffFor,
  remainingLockout,
  MAX_FREE_ATTEMPTS,
  MAX_BACKOFF_MS,
  BACKOFF_MINUTES,
} from '@/features/security/domain/policy';

describe('minimumLength', () => {
  it('requires fewer characters for a PIN than for a password', () => {
    expect(minimumLength('pin')).toBe(MIN_PIN_LENGTH);
    expect(minimumLength('password')).toBe(MIN_PASSWORD_LENGTH);
    expect(MIN_PIN_LENGTH).toBeLessThan(MIN_PASSWORD_LENGTH);
  });

  it('requires enough digits that a PIN is not trivially guessed', () => {
    expect(MIN_PIN_LENGTH).toBeGreaterThanOrEqual(6);
  });
});

describe('validateSecret', () => {
  it('accepts a six digit PIN', () => {
    expect(validateSecret('pin', '123456')).toBeNull();
  });

  it('rejects a PIN shorter than the minimum', () => {
    expect(validateSecret('pin', '123')).toBe('tooShort');
    expect(validateSecret('pin', '')).toBe('tooShort');
  });

  it('rejects a PIN containing anything but digits', () => {
    expect(validateSecret('pin', '12a456')).toBe('notNumeric');
    expect(validateSecret('pin', '12 456')).toBe('notNumeric');
    expect(validateSecret('pin', '１２３４５６')).toBe('notNumeric');
  });

  it('reports length before content, so the hint is the useful one', () => {
    expect(validateSecret('pin', 'ab')).toBe('tooShort');
  });

  it('accepts a password of any characters at the minimum length', () => {
    expect(validateSecret('password', 'abcdefgh')).toBeNull();
    expect(validateSecret('password', 'p@ss w0rd')).toBeNull();
  });

  it('rejects a short password', () => {
    expect(validateSecret('password', 'abcde')).toBe('tooShort');
  });

  it('does not impose the numeric rule on passwords', () => {
    expect(validateSecret('password', 'letters!')).toBeNull();
  });
});

describe('attempt backoff', () => {
  it('lets the first few attempts through without waiting', () => {
    for (let failures = 0; failures <= MAX_FREE_ATTEMPTS; failures += 1) {
      expect(backoffFor(failures)).toBe(0);
    }
  });

  it('walks up the ladder of waits, a step per failure', () => {
    BACKOFF_MINUTES.forEach((minutes, step) => {
      expect(backoffFor(MAX_FREE_ATTEMPTS + 1 + step)).toBe(minutes * 60_000);
    });
  });

  it('stops climbing so the user is never locked out forever', () => {
    expect(backoffFor(MAX_FREE_ATTEMPTS + 40)).toBe(MAX_BACKOFF_MS);
  });

  it('counts the wait down from the last failure', () => {
    const failures = MAX_FREE_ATTEMPTS + 1;
    const first = BACKOFF_MINUTES[0] * 60_000;
    const at = 1_000_000;

    expect(remainingLockout(failures, at, at)).toBe(first);
    expect(remainingLockout(failures, at, at + first / 2)).toBe(first / 2);
    expect(remainingLockout(failures, at, at + first)).toBe(0);
  });

  it('never waits when nothing has failed', () => {
    expect(remainingLockout(0, null, Date.now())).toBe(0);
  });

  it('asks for a PIN long enough that guessing is not trivial', () => {
    expect(MIN_PIN_LENGTH).toBeGreaterThanOrEqual(6);
    expect(validateSecret('pin', '12345')).toBe('tooShort');
  });
});
