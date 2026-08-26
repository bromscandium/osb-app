import { describe, expect, it } from 'bun:test';

import {
  appendToExpression,
  nextBracket,
  evaluate,
  isExpression,
  tokenize,
} from '@/lib/money/evaluate';

describe('tokenize', () => {
  it('splits numbers and operators', () => {
    expect(tokenize('12+3')).toEqual(['12', '+', '3']);
  });

  it('accepts a comma as a decimal separator', () => {
    expect(tokenize('1,5*2')).toEqual(['1.5', '*', '2']);
  });

  it('treats a leading minus as a sign, not subtraction', () => {
    expect(tokenize('-5')).toEqual(['-5']);
    expect(tokenize('3*-2')).toEqual(['3', '*', '-2']);
  });

  it('returns nothing for characters it does not understand', () => {
    expect(tokenize('12&3')).toEqual([]);
  });
});

describe('evaluate', () => {
  it('returns a plain number unchanged', () => {
    expect(evaluate('42')).toBe(42);
    expect(evaluate('12.5')).toBe(12.5);
  });

  it('adds and subtracts left to right', () => {
    expect(evaluate('10+5-3')).toBe(12);
  });

  it('respects operator precedence', () => {
    expect(evaluate('2+3*4')).toBe(14);
    expect(evaluate('2*3+4')).toBe(10);
    expect(evaluate('10-4/2')).toBe(8);
  });

  it('handles the split-a-bill case it exists for', () => {
    expect(evaluate('1200/3')).toBe(400);
    expect(evaluate('249.9+35.5')).toBeCloseTo(285.4, 6);
  });

  it('refuses to divide by zero rather than returning Infinity', () => {
    expect(evaluate('5/0')).toBeNull();
  });

  it('returns null for an incomplete expression', () => {
    expect(evaluate('')).toBeNull();
    expect(evaluate('5+')).toBeNull();
    expect(evaluate('+')).toBeNull();
  });

  it('returns null for input it cannot parse', () => {
    expect(evaluate('abc')).toBeNull();
    expect(evaluate('5(3)')).toBeNull();
  });
});

describe('appendToExpression', () => {
  it('appends digits', () => {
    expect(appendToExpression('', '1')).toBe('1');
    expect(appendToExpression('12', '3')).toBe('123');
  });

  it('types over a lone zero instead of leaving it in front', () => {
    expect(appendToExpression('0', '1')).toBe('1');
    expect(appendToExpression('12+0', '3')).toBe('12+3');
    expect(appendToExpression('(0', '5')).toBe('(5');
  });

  it('keeps a zero that means something', () => {
    expect(appendToExpression('10', '5')).toBe('105');
    expect(appendToExpression('0.', '5')).toBe('0.5');
    expect(appendToExpression('0', '.')).toBe('0.');
  });

  it('clears and backspaces', () => {
    expect(appendToExpression('123', 'clear')).toBe('');
    expect(appendToExpression('123', 'backspace')).toBe('12');
    expect(appendToExpression('', 'backspace')).toBe('');
  });

  it('replaces a trailing operator instead of stacking them', () => {
    expect(appendToExpression('5+', '*')).toBe('5*');
  });

  it('ignores an operator typed first, except minus', () => {
    expect(appendToExpression('', '*')).toBe('');
    expect(appendToExpression('', '-')).toBe('-');
  });

  it('never allows two decimal points in one number', () => {
    expect(appendToExpression('1.5', '.')).toBe('1.5');
    expect(appendToExpression('1.5+2', '.')).toBe('1.5+2.');
  });

  it('prefixes a bare decimal point with zero', () => {
    expect(appendToExpression('', '.')).toBe('0.');
    expect(appendToExpression('5+', '.')).toBe('5+0.');
  });
});

describe('isExpression', () => {
  it('is true only when an operator is present', () => {
    expect(isExpression('12')).toBe(false);
    expect(isExpression('12+3')).toBe(true);
    expect(isExpression('-12')).toBe(false);
  });
});

describe('percent', () => {
  it('turns the number it follows into hundredths', () => {
    expect(appendToExpression('50', '%')).toBe('0.5');
    expect(appendToExpression('200*15', '%')).toBe('200*0.15');
  });

  it('leaves an expression that ends on an operator alone', () => {
    expect(appendToExpression('12+', '%')).toBe('12+');
    expect(appendToExpression('', '%')).toBe('');
  });
});

describe('brackets', () => {
  it('works out what is inside them first', () => {
    expect(evaluate('(2+3)*4')).toBe(20);
    expect(evaluate('2+3*4')).toBe(14);
    expect(evaluate('((1+2)*(3+4))')).toBe(21);
  });

  it('refuses a pair that never closes', () => {
    expect(evaluate('(2+3')).toBeNull();
    expect(evaluate('2+3)')).toBeNull();
  });

  it('offers the bracket the expression is waiting for', () => {
    expect(nextBracket('')).toBe('(');
    expect(nextBracket('2*')).toBe('(');
    expect(nextBracket('(2+3')).toBe(')');
    expect(nextBracket('(2+3)')).toBe('(');
  });

  it('appends the one it offered', () => {
    expect(appendToExpression('2*', 'bracket')).toBe('2*(');
    expect(appendToExpression('2*(3', 'bracket')).toBe('2*(3)');
  });
});
