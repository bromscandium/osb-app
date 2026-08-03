import { describe, expect, it } from 'bun:test';

import {
  MIN_PASSWORD_LENGTH,
  MIN_PIN_LENGTH,
  minimumLength,
  validateSecret,
} from '@/features/security/policy';

describe('minimumLength', () => {
  it('requires fewer characters for a PIN than for a password', () => {
    expect(minimumLength('pin')).toBe(MIN_PIN_LENGTH);
    expect(minimumLength('password')).toBe(MIN_PASSWORD_LENGTH);
    expect(MIN_PIN_LENGTH).toBeLessThan(MIN_PASSWORD_LENGTH);
  });

  it('requires at least four digits for a PIN', () => {
    expect(MIN_PIN_LENGTH).toBeGreaterThanOrEqual(4);
  });
});

describe('validateSecret', () => {
  it('accepts a four digit PIN', () => {
    expect(validateSecret('pin', '1234')).toBeNull();
  });

  it('rejects a PIN shorter than the minimum', () => {
    expect(validateSecret('pin', '123')).toBe('tooShort');
    expect(validateSecret('pin', '')).toBe('tooShort');
  });

  it('rejects a PIN containing anything but digits', () => {
    expect(validateSecret('pin', '12a4')).toBe('notNumeric');
    expect(validateSecret('pin', '12 4')).toBe('notNumeric');
    expect(validateSecret('pin', '１２３４')).toBe('notNumeric');
  });

  it('reports length before content, so the hint is the useful one', () => {
    expect(validateSecret('pin', 'ab')).toBe('tooShort');
  });

  it('accepts a password of any characters at the minimum length', () => {
    expect(validateSecret('password', 'abcdef')).toBeNull();
    expect(validateSecret('password', 'p@ss w0rd')).toBeNull();
  });

  it('rejects a short password', () => {
    expect(validateSecret('password', 'abcde')).toBe('tooShort');
  });

  it('does not impose the numeric rule on passwords', () => {
    expect(validateSecret('password', 'letters')).toBeNull();
  });
});
