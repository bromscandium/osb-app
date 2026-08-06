import { describe, expect, it } from 'bun:test';

import {
  contains,
  every,
  magnitudeBetween,
  oneOf,
  search,
  withinRange,
  words,
} from '@/lib/db/filters';
import { transactions } from '@/lib/db/schema/transactions';
import { payees } from '@/lib/db/schema/payees';

describe('oneOf', () => {
  it('constrains nothing when nothing is chosen', () => {
    expect(oneOf(transactions.type, [])).toBeUndefined();
  });

  it('constrains the column when something is', () => {
    expect(oneOf(transactions.type, ['expense'])).toBeDefined();
  });
});

describe('words', () => {
  it('splits on any run of whitespace', () => {
    expect(words('  aroma   kava ')).toEqual(['aroma', 'kava']);
  });

  it('lowercases so the search does not care about case', () => {
    expect(words('AROMA')).toEqual(['aroma']);
  });

  it('finds nothing in whitespace', () => {
    expect(words('   ')).toEqual([]);
  });
});

describe('search', () => {
  it('asks for every word separately, so all must match', () => {
    expect(search([payees.name], 'aroma kava')).toHaveLength(2);
  });

  it('asks for nothing when there is nothing to search for', () => {
    expect(search([payees.name], '')).toHaveLength(0);
  });

  it('asks for nothing when there is nowhere to look', () => {
    expect(search([], 'aroma')).toHaveLength(0);
    expect(contains([], 'aroma')).toBeUndefined();
  });
});

describe('withinRange', () => {
  it('is open at either end', () => {
    expect(withinRange(transactions.occurredAt, null, null)).toBeUndefined();
    expect(
      withinRange(transactions.occurredAt, '2026-01-01', null),
    ).toBeDefined();
    expect(
      withinRange(transactions.occurredAt, null, '2026-12-31'),
    ).toBeDefined();
    expect(
      withinRange(transactions.occurredAt, '2026-01-01', '2026-12-31'),
    ).toBeDefined();
  });
});

describe('magnitudeBetween', () => {
  it('ignores the sign, so an expense and an income of the same size match', () => {
    expect(magnitudeBetween(transactions.amount, 100, 900)).toHaveLength(2);
    expect(magnitudeBetween(transactions.amount, null, null)).toHaveLength(0);
  });
});

describe('every', () => {
  it('drops what was never constrained', () => {
    expect(every([undefined, undefined])).toBeUndefined();
    expect(
      every([oneOf(transactions.type, ['expense']), undefined]),
    ).toBeDefined();
  });
});
