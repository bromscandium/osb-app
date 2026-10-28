import { describe, expect, it } from 'bun:test';

import { feeInBase } from '@/lib/money/base-amount';
import {
  appendToExpression,
  evaluate,
  nextBracket,
} from '@/lib/money/evaluate';
import {
  DEFAULT_BASE_CURRENCY,
  formatMoney,
  parseAmountInput,
} from '@/lib/money/format';
import { isZero, toMicros } from '@/lib/money/micros';

describe('feeInBase', () => {
  it('is zero when there is no fee', () => {
    expect(Number(feeInBase({}, 'UAH'))).toBe(0);
    expect(Number(feeInBase({ fee: null }, 'UAH'))).toBe(0);
    expect(
      Number(feeInBase({ fee: 0, feeCurrency: 'USD', feeFxRate: 40 }, 'UAH')),
    ).toBe(0);
  });

  it('treats a fee with no currency as already in base', () => {
    expect(Number(feeInBase({ fee: 2_500_000, feeFxRate: 40 }, 'UAH'))).toBe(
      2_500_000,
    );
  });

  it('converts a foreign fee at its rate and keeps it positive', () => {
    expect(
      Number(
        feeInBase(
          { fee: -2_500_000, feeCurrency: 'USD', feeFxRate: 40 },
          'UAH',
        ),
      ),
    ).toBe(100_000_000);
  });

  it('uses a rate of one when the fee has no rate', () => {
    expect(
      Number(feeInBase({ fee: 3_000_000, feeCurrency: 'USD' }, 'UAH')),
    ).toBe(3_000_000);
  });
});

describe('evaluate', () => {
  it.each([
    ['5-3', 2],
    ['(5)-3', 2],
    ['1 + 2', 3],
    ['8-3-2', 3],
    ['8/4/2', 1],
    ['6/3', 2],
    ['2+3*4', 14],
    ['2*-3', -6],
    ['(-3)+1', -2],
    ['(1+2)*3', 9],
    ['2*(3)', 6],
    ['1,5+1', 2.5],
  ])('%s is %p', (input, expected) => {
    expect(evaluate(input)).toBe(expected);
  });

  it.each(['1/0', '1/0+1', '(2)(1/0)', '2*+3', '(1+2', '1+2)', '+1', ''])(
    '%s has no value',
    (input) => {
      expect(evaluate(input)).toBeNull();
    },
  );
});

describe('nextBracket', () => {
  it('opens a bracket after an operator inside an open group', () => {
    expect(nextBracket('(1+')).toBe('(');
  });
});

describe('appendToExpression', () => {
  it('turns the trailing number into a percentage', () => {
    expect(appendToExpression('12', '%')).toBe('0.12');
    expect(appendToExpression('1.', '%')).toBe('0.01');
    expect(appendToExpression('12.5', '%')).toBe('0.125');
  });

  it('replaces a trailing operator', () => {
    expect(appendToExpression('12+', '*')).toBe('12*');
  });

  it('appends an operator after a number', () => {
    expect(appendToExpression('5', '+')).toBe('5+');
  });
});

describe('format', () => {
  it('defaults to hryvnia as the base currency', () => {
    expect(DEFAULT_BASE_CURRENCY).toBe('UAH');
  });

  it('formats in English when no locale is given', () => {
    expect(formatMoney(toMicros(1234.5), 'USD')).toBe('$1,234.50');
  });

  it('reads blank input as no amount', () => {
    expect(parseAmountInput('')).toBeNull();
    expect(parseAmountInput(' ')).toBeNull();
    expect(parseAmountInput('.')).toBeNull();
  });
});

describe('isZero', () => {
  it('is false for a non-zero amount', () => {
    expect(isZero(toMicros(1))).toBe(false);
    expect(isZero(toMicros(0))).toBe(true);
  });
});
