import { describe, expect, it } from 'bun:test';

import {
  boughtItems,
  taggedTotals,
  wholeLines,
  type ItemLink,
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

const link = (
  transactionId: string,
  name: string,
  amount: number | null,
): ItemLink => ({ transactionId, name, amount });

describe('what was bought', () => {
  it('gives each item the price it was bought for', () => {
    const totals = boughtItems(
      [row({ itemsLine: 'bread, wine', amount: -505_000_000 })],
      [link('one', 'bread', 5_000_000), link('one', 'wine', 500_000_000)],
      'UAH',
    );

    const found = new Map(totals.map((one) => [one.name, Number(one.total)]));

    expect(found.get('bread')).toBe(-5_000_000);
    expect(found.get('wine')).toBe(-500_000_000);
  });

  it('shares what is left between the items carrying no price', () => {
    const totals = boughtItems(
      [row({ itemsLine: 'bread, wine, water', amount: -100_000_000 })],
      [
        link('one', 'bread', 40_000_000),
        link('one', 'wine', null),
        link('one', 'water', null),
      ],
      'UAH',
    );

    const found = new Map(totals.map((one) => [one.name, Number(one.total)]));

    expect(found.get('bread')).toBe(-40_000_000);
    expect(found.get('wine')).toBe(-30_000_000);
    expect(found.get('water')).toBe(-30_000_000);
  });

  it('falls back to the written line when nothing is linked yet', () => {
    const totals = boughtItems(
      [row({ itemsLine: 'water, coffee' })],
      [],
      'UAH',
    );

    expect(totals.map((one) => one.name).sort()).toEqual(['coffee', 'water']);
    expect(Number(totals[0]?.total)).toBe(-50_000_000);
    expect(totals[0]?.count).toBe(1);
  });

  it('keeps whole micros, with nothing lost to a fraction', () => {
    const totals = boughtItems(
      [row({ itemsLine: 'a, b, c', amount: -100_000_000 })],
      [],
      'UAH',
    );

    const sum = totals.reduce((held, one) => held + Number(one.total), 0);

    expect(totals.every((one) => Number.isInteger(Number(one.total)))).toBe(
      true,
    );
    expect(sum).toBe(-100_000_000);
  });

  it('counts the same item bought twice', () => {
    const totals = boughtItems(
      [
        row({ id: 'a', itemsLine: 'coffee' }),
        row({ id: 'b', itemsLine: 'Coffee' }),
      ],
      [],
      'UAH',
    );

    expect(totals).toHaveLength(1);
    expect(totals[0]?.count).toBe(2);
  });

  it('leaves income and untitled rows out', () => {
    expect(
      boughtItems([row({ type: 'income', itemsLine: 'pay' })], [], 'UAH'),
    ).toHaveLength(0);
    expect(boughtItems([row({ itemsLine: null })], [], 'UAH')).toHaveLength(0);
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
