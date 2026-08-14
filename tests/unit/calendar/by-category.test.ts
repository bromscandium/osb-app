import { describe, expect, it } from 'bun:test';

import {
  summariseByCategory,
  type CategoryRow,
} from '@/features/calendar/domain/by-category';
import { fromMicros, toMicros } from '@/lib/money';

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  id: Math.random().toString(36),
  type: 'expense',
  amount: toMicros(-10),
  currency: 'EUR',
  fxRate: 1,
  occurredAt: '2026-08-12T10:00:00.000Z',
  accountId: 'account-1',
  counterAccountId: null,
  categoryId: 'groceries',
  categoryName: 'Groceries',
  categoryIcon: 'ShoppingCart',
  categoryColor: '#ff0000',
  accountName: 'Cash',
  payeeName: null,
  note: null,
  tagNames: [],
  ...overrides,
});

const summarise = (rows: CategoryRow[]) =>
  summariseByCategory(rows, 'EUR', 'Other');

describe('summariseByCategory', () => {
  it('puts what was spent before what was earned', () => {
    const sections = summarise([
      row({ type: 'income', amount: toMicros(500), categoryId: 'salary' }),
      row({ amount: toMicros(-10) }),
    ]);

    expect(sections.map((section) => section.key)).toEqual([
      'expense',
      'income',
    ]);
  });

  it('orders spending from the largest down', () => {
    const sections = summarise([
      row({ categoryId: 'a', categoryName: 'Small', amount: toMicros(-5) }),
      row({ categoryId: 'b', categoryName: 'Large', amount: toMicros(-500) }),
      row({ categoryId: 'c', categoryName: 'Middle', amount: toMicros(-50) }),
    ]);

    expect(sections[0]?.data.map((entry) => entry.name)).toEqual([
      'Large',
      'Middle',
      'Small',
    ]);
  });

  it('orders income from the largest down too', () => {
    const sections = summarise([
      row({ type: 'income', categoryId: 'a', amount: toMicros(20) }),
      row({ type: 'income', categoryId: 'b', amount: toMicros(900) }),
    ]);

    expect(sections[0]?.data.map((entry) => fromMicros(entry.total))).toEqual([
      900, 20,
    ]);
  });

  it('adds up everything filed under one category', () => {
    const sections = summarise([
      row({ amount: toMicros(-10) }),
      row({ amount: toMicros(-15) }),
    ]);

    expect(sections[0]?.data).toHaveLength(1);
    expect(fromMicros(sections[0]?.data[0]?.total ?? toMicros(0))).toBe(-25);
    expect(sections[0]?.data[0]?.count).toBe(2);
  });

  it('names what has no category rather than dropping it', () => {
    const sections = summarise([
      row({
        categoryId: null,
        categoryName: null,
        categoryIcon: null,
        categoryColor: null,
        amount: toMicros(-7),
      }),
    ]);

    expect(sections[0]?.data[0]?.name).toBe('Other');
    expect(sections[0]?.data[0]?.icon).toBeNull();
  });

  it('carries the icon and colour the category was given', () => {
    const sections = summarise([row({ amount: toMicros(-7) })]);

    expect(sections[0]?.data[0]?.icon).toBe('ShoppingCart');
    expect(sections[0]?.data[0]?.color).toBe('#ff0000');
  });

  it('leaves out transfers and opening balances, which belong to no category', () => {
    const sections = summarise([
      row({ type: 'transfer', amount: toMicros(-100) }),
      row({ type: 'opening', amount: toMicros(1000) }),
    ]);

    expect(sections).toEqual([]);
  });

  it('offers no empty section', () => {
    const sections = summarise([row({ amount: toMicros(-10) })]);

    expect(sections.map((section) => section.key)).toEqual(['expense']);
  });

  it('converts a foreign row before comparing it', () => {
    const sections = summarise([
      row({
        categoryId: 'a',
        categoryName: 'Kyiv',
        amount: toMicros(-1000),
        currency: 'UAH',
        fxRate: 0.02,
      }),
      row({ categoryId: 'b', categoryName: 'Prague', amount: toMicros(-25) }),
    ]);

    expect(sections[0]?.data.map((entry) => entry.name)).toEqual([
      'Prague',
      'Kyiv',
    ]);
  });
});
