import { describe, expect, it } from 'bun:test';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { highlightsOf } from '@/features/reports/domain/highlights';
import { fromMicros, toMicros } from '@/lib/money';

let seq = 0;

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  id: `row-${(seq += 1)}`,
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

const labels = { uncategorised: 'Other', unnamed: 'Payment' };
const of = (rows: CategoryRow[], before: CategoryRow[] = []) =>
  highlightsOf(rows, before, 'EUR', labels);

describe('the month in a sentence', () => {
  it('adds up what was spent, ignoring what came in', () => {
    const result = of([
      row({ amount: toMicros(-30) }),
      row({ amount: toMicros(-12) }),
      row({ type: 'income', amount: toMicros(900) }),
    ]);

    expect(fromMicros(result.spent)).toBe(-42);
  });

  it('leaves transfers out, which move money without spending it', () => {
    const result = of([
      row({ amount: toMicros(-30) }),
      row({ type: 'transfer', amount: toMicros(-500) }),
    ]);

    expect(fromMicros(result.spent)).toBe(-30);
  });

  it('says how much more went than the time before', () => {
    const result = of(
      [row({ amount: toMicros(-120) })],
      [row({ amount: toMicros(-100) })],
    );

    expect(fromMicros(result.change)).toBe(-20);
    expect(result.ratio).toBeCloseTo(0.2, 5);
  });

  it('says how much less, when less went', () => {
    const result = of(
      [row({ amount: toMicros(-50) })],
      [row({ amount: toMicros(-100) })],
    );

    expect(fromMicros(result.change)).toBe(50);
    expect(result.ratio).toBeCloseTo(-0.5, 5);
  });

  it('compares against nothing without dividing by it', () => {
    expect(of([row({ amount: toMicros(-50) })]).ratio).toBeNull();
  });

  it('names the three categories that took the most', () => {
    const result = of([
      row({ categoryId: 'a', categoryName: 'Rent', amount: toMicros(-800) }),
      row({ categoryId: 'b', categoryName: 'Food', amount: toMicros(-300) }),
      row({ categoryId: 'c', categoryName: 'Fun', amount: toMicros(-100) }),
      row({ categoryId: 'd', categoryName: 'Bus', amount: toMicros(-20) }),
    ]);

    expect(result.categories.map((entry) => entry.name)).toEqual([
      'Rent',
      'Food',
      'Fun',
    ]);
  });

  it('gathers a category spread over several payments', () => {
    const result = of([
      row({ categoryId: 'a', categoryName: 'Food', amount: toMicros(-30) }),
      row({ categoryId: 'a', categoryName: 'Food', amount: toMicros(-40) }),
    ]);

    expect(result.categories).toHaveLength(1);
    expect(fromMicros(result.categories[0]?.total ?? toMicros(0))).toBe(-70);
  });

  it('names the single payments that dwarf the rest', () => {
    const result = of([
      row({ payeeName: 'Landlord', amount: toMicros(-800) }),
      row({ payeeName: 'Silpo', amount: toMicros(-40) }),
      row({ payeeName: 'Bus', amount: toMicros(-2) }),
      row({ payeeName: 'Coffee', amount: toMicros(-1) }),
    ]);

    expect(result.expenses.map((entry) => entry.name)).toEqual([
      'Landlord',
      'Silpo',
      'Bus',
    ]);
  });

  it('falls back to a name rather than showing an empty row', () => {
    const result = of([
      row({ payeeName: null, categoryName: null, note: null }),
    ]);

    expect(result.expenses[0]?.name).toBe('Payment');
    expect(result.categories[0]?.name).toBe('Other');
  });

  it('converts before comparing, so a foreign row does not win by its number', () => {
    const result = of([
      row({
        categoryId: 'a',
        categoryName: 'Kyiv',
        amount: toMicros(-1000),
        currency: 'UAH',
        fxRate: 0.02,
      }),
      row({ categoryId: 'b', categoryName: 'Prague', amount: toMicros(-25) }),
    ]);

    expect(result.categories.map((entry) => entry.name)).toEqual([
      'Prague',
      'Kyiv',
    ]);
  });

  it('has nothing to say about an empty month', () => {
    const result = of([]);

    expect(fromMicros(result.spent)).toBe(0);
    expect(result.categories).toEqual([]);
    expect(result.expenses).toEqual([]);
  });
});
