import { describe, expect, it } from 'bun:test';

import {
  addMicros,
  convertMicros,
  formatAmountInput,
  fromMicros,
  isZero,
  MICROS_PER_UNIT,
  microsFromRaw,
  negateMicros,
  parseAmountInput,
  sumMicros,
  toMicros,
} from '@/lib/money';

describe('micros', () => {
  it('scales by one million', () => {
    expect(MICROS_PER_UNIT).toBe(1_000_000);
    expect(toMicros(1)).toBe(microsFromRaw(1_000_000));
  });

  it('matches the reference dataset values', () => {
    expect(toMicros(-6845.85)).toBe(microsFromRaw(-6845850000));
    expect(fromMicros(microsFromRaw(-6845850000))).toBe(-6845.85);
    expect(fromMicros(microsFromRaw(1270501346))).toBe(1270.501346);
  });

  it('keeps expenses negative and income positive', () => {
    expect(fromMicros(toMicros(-85))).toBeLessThan(0);
    expect(fromMicros(toMicros(85))).toBeGreaterThan(0);
  });

  it('round-trips without drift on values that break floats in cents', () => {
    for (const value of [0.1, 0.2, 1.005, 12.345678, -0.07, 99999.99]) {
      expect(fromMicros(toMicros(value))).toBeCloseTo(value, 6);
    }
  });

  it('avoids the classic float addition error', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(addMicros(toMicros(0.1), toMicros(0.2))).toBe(toMicros(0.3));
  });

  it('rounds rather than truncates', () => {
    expect(toMicros(0.0000005)).toBe(microsFromRaw(1));
    expect(toMicros(-0.0000005)).toBe(microsFromRaw(-0));
  });

  it('negates without changing magnitude', () => {
    expect(negateMicros(toMicros(12.5))).toBe(toMicros(-12.5));
    expect(negateMicros(negateMicros(toMicros(3)))).toBe(toMicros(3));
  });

  it('sums an empty list to zero', () => {
    expect(isZero(sumMicros([]))).toBe(true);
  });

  it('sums mixed signs exactly', () => {
    const total = sumMicros([toMicros(10.1), toMicros(-3.35), toMicros(0.25)]);
    expect(total).toBe(toMicros(7));
  });

  it('converts by an fx rate and stays an integer', () => {
    const converted = convertMicros(toMicros(100), 0.0231);
    expect(Number.isInteger(fromMicros(converted) * MICROS_PER_UNIT)).toBe(
      true,
    );
    expect(fromMicros(converted)).toBeCloseTo(2.31, 6);
  });
});

describe('parseAmountInput', () => {
  it('accepts both decimal separators', () => {
    expect(parseAmountInput('12.5')).toBe(12.5);
    expect(parseAmountInput('12,5')).toBe(12.5);
  });

  it('ignores whitespace used as a thousands separator', () => {
    expect(parseAmountInput('1 234.56')).toBe(1234.56);
  });

  it('rejects input that is not a number', () => {
    expect(parseAmountInput('')).toBeNull();
    expect(parseAmountInput('.')).toBeNull();
    expect(parseAmountInput('abc')).toBeNull();
    expect(parseAmountInput('12.5.6')).toBeNull();
  });

  it('rejects infinity rather than accepting it as a number', () => {
    expect(parseAmountInput('Infinity')).toBeNull();
  });
});

describe('formatAmountInput', () => {
  it('always renders two decimals', () => {
    expect(formatAmountInput(toMicros(12))).toBe('12.00');
    expect(formatAmountInput(toMicros(-0.5))).toBe('-0.50');
  });
});
