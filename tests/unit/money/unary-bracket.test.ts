import { describe, expect, it } from 'bun:test';

import { evaluate } from '@/lib/money/evaluate';

describe('a minus before a bracket', () => {
  it.each([
    ['-(2+3)', -5],
    ['2*-(3)', -6],
    ['8/-(2)', -4],
    ['-(2+3)*4', -20],
    ['1-(-(2))', 3],
    ['-(1)+-(2)', -3],
    ['10/-(1+1)*3', -15],
  ])('%s is %d', (input, expected) => {
    expect(evaluate(input)).toBe(expected);
  });
});

describe('a minus with nothing after it', () => {
  it.each(['(-)5', '2*(-)3', '-', '(-)'])('%s has no value', (input) => {
    expect(evaluate(input)).toBeNull();
  });
});
