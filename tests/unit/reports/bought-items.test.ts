import { describe, expect, it } from 'bun:test';

import {
  boughtItems,
  taggedTotals,
  wholeLines,
} from '@/features/reports/domain/bought-items';
import type { CategoryRow } from '@/features/calendar/domain/by-category';

const row = (over: Partial<CategoryRow> = {}): CategoryRow =>
  ({
    id: 'one',
    type: 'expense',
    amount: -100_000_000,
    currency: 'UAH',
    fxRate: 1,
    occurredAt: '2026-09-01T10:00:00.000Z',
    note: null,
    accountId: 'account',
    counterAccountId: null,
    categoryId: 'category',
    accountName: 'Mono',
    categoryName: 'Food',
    itemsLine: null,
    ...over,
  }) as CategoryRow;

describe('what was bought', () => {
  it('splits a line into items and shares the amount between them', () => {
    const totals = boughtItems([row({ itemsLine: 'water, coffee' })], 'UAH');

    expect(totals.map((one) => one.name).sort()).toEqual(['coffee', 'water']);
    expect(Number(totals[0]?.total)).toBe(-50_000_000);
    expect(totals[0]?.count).toBe(1);
  });

  it('counts the same item bought twice', () => {
    const totals = boughtItems(
      [
        row({ id: 'a', itemsLine: 'coffee' }),
        row({ id: 'b', itemsLine: 'Coffee' }),
      ],
      'UAH',
    );

    expect(totals).toHaveLength(1);
    expect(totals[0]?.count).toBe(2);
  });

  it('leaves income and untitled rows out', () => {
    expect(
      boughtItems([row({ type: 'income', itemsLine: 'pay' })], 'UAH'),
    ).toHaveLength(0);
    expect(boughtItems([row({ itemsLine: null })], 'UAH')).toHaveLength(0);
  });
});

describe('what was tagged', () => {
  it('reads tags from the links, not from the row', () => {
    const totals = taggedTotals(
      [row({ id: 'a' })],
      [
        { transactionId: 'a', name: 'holiday' },
        { transactionId: 'a', name: 'food' },
      ],
      'UAH',
    );

    expect(totals.map((one) => one.name).sort()).toEqual(['food', 'holiday']);
    expect(Number(totals[0]?.total)).toBe(-50_000_000);
  });

  it('holds its ground when a row carries no links at all', () => {
    expect(taggedTotals([row()], [], 'UAH')).toEqual([]);
  });
});

describe('what a whole purchase was', () => {
  it('keeps the line together instead of splitting it on commas', () => {
    const totals = wholeLines([row({ itemsLine: 'water, coffee' })], 'UAH');

    expect(totals).toHaveLength(1);
    expect(totals[0]?.name).toBe('water, coffee');
    expect(Number(totals[0]?.total)).toBe(-100_000_000);
  });

  it('counts the same basket bought again, spacing aside', () => {
    const totals = wholeLines(
      [
        row({ id: 'a', itemsLine: 'water, coffee' }),
        row({ id: 'b', itemsLine: 'water ,coffee,' }),
      ],
      'UAH',
    );

    expect(totals).toHaveLength(1);
    expect(totals[0]?.count).toBe(2);
  });
});
