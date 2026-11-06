import { describe, expect, it } from 'bun:test';

import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';
import type { SQL } from 'drizzle-orm';

import {
  contains,
  foldedLike,
  every,
  amountBetween,
  oneOf,
  search,
  withinRange,
  words,
} from '@/lib/db/filters';
import { transactions } from '@/lib/db/schema/transactions';
import { items } from '@/lib/db/schema/items';

const dialect = new SQLiteSyncDialect();
const rendered = (condition: SQL | undefined) =>
  condition ? dialect.sqlToQuery(condition) : undefined;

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
    expect(search([items.name], 'aroma kava')).toHaveLength(2);
  });

  it('asks for nothing when there is nothing to search for', () => {
    expect(search([items.name], '')).toHaveLength(0);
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

describe('amountBetween', () => {
  it('ignores the sign, so an expense and an income of the same size match', () => {
    expect(amountBetween(transactions.amount, 100, 900)).toHaveLength(2);
    expect(amountBetween(transactions.amount, null, null)).toHaveLength(0);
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

describe('foldedLike', () => {
  it('folds only a single-letter non-ASCII capital, which SQLite lower() leaves alone', () => {
    expect(rendered(foldedLike(items.name, 'aї1ŉʼß'))).toEqual({
      sql: 'replace(lower("items"."name"), ?, ?) like ?',
      params: ['Ї', 'ї', '%aї1ŉʼß%'],
      typings: ['none', 'none', 'none'],
    });
  });

  it('leaves plain ASCII to lower()', () => {
    expect(rendered(foldedLike(items.name, 'kava'))?.sql).toBe(
      'lower("items"."name") like ?',
    );
  });
});

describe('the conditions they build', () => {
  it('bounds a range at both ends, one end, or neither', () => {
    const column = transactions.occurredAt;

    expect(rendered(withinRange(column, 'a', 'b'))).toMatchObject({
      sql: '"transactions"."occurred_at" between ? and ?',
      params: ['a', 'b'],
    });
    expect(rendered(withinRange(column, 'a', null))).toMatchObject({
      sql: '"transactions"."occurred_at" >= ?',
      params: ['a'],
    });
    expect(rendered(withinRange(column, null, 'b'))).toMatchObject({
      sql: '"transactions"."occurred_at" <= ?',
      params: ['b'],
    });
  });

  it('bounds an amount from below and from above', () => {
    expect(
      amountBetween(transactions.amount, 100, null).map((one) => rendered(one)),
    ).toMatchObject([{ sql: '"transactions"."amount" >= ?', params: [100] }]);
    expect(
      amountBetween(transactions.amount, null, 900).map((one) => rendered(one)),
    ).toMatchObject([{ sql: '"transactions"."amount" <= ?', params: [900] }]);
  });

  it('asks any of the columns for the word', () => {
    expect(rendered(contains([items.name, items.name], 'kava'))?.sql).toBe(
      '(lower("items"."name") like ? or lower("items"."name") like ?)',
    );
  });
});
