import { describe, expect, it } from 'bun:test';

import { appendToExpression, evaluate } from '@/lib/money/evaluate';

describe('the calculator at its edges', () => {
  it('refuses a division by zero even when it is divided into again', () => {
    expect(evaluate('1/(1/0)')).toBeNull();
  });

  it('refuses a number too long to hold', () => {
    expect(evaluate(`1/${'9'.repeat(400)}`)).toBeNull();
  });

  it('closes a negated bracket once and reads the next bracket plainly', () => {
    expect(evaluate('-(1)+(2)')).toBe(1);
  });

  it('starts a decimal after an operator with a zero', () => {
    expect(appendToExpression('12+', '.')).toBe('12+0.');
    expect(appendToExpression('1.5+2', '.')).toBe('1.5+2.');
    expect(appendToExpression('1.5', '.')).toBe('1.5');
  });
});

describe('a second decimal point in the same number', () => {
  it('is ignored however many digits follow the first', () => {
    expect(appendToExpression('1.55', '.')).toBe('1.55');
  });

  it('leaves an unclosed bracket unreadable', () => {
    expect(evaluate('1+(2+3')).toBeNull();
  });
});
