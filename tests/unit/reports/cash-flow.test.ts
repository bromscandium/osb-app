import { describe, expect, it } from 'bun:test';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import {
  bucketOf,
  cashFlow,
  netWorthOverTime,
} from '@/features/reports/domain/cash-flow';
import { fromMicros, toMicros } from '@/lib/money';

let seq = 0;

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  id: `row-${(seq += 1)}`,
  type: 'expense',
  amount: toMicros(-10),
  currency: 'EUR',
  fxRate: 1,
  occurredAt: new Date(2026, 7, 12, 10).toISOString(),
  accountId: 'account-1',
  counterAccountId: null,
  categoryId: 'groceries',
  categoryName: 'Groceries',
  categoryIcon: null,
  categoryColor: null,
  accountName: 'Cash',
  itemsLine: null,
  note: null,
  tagNames: [],
  ...overrides,
});

const on = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 12).toISOString();

describe('cash flow', () => {
  it('separates what came in from what went out', () => {
    const flow = cashFlow(
      [
        row({ type: 'income', amount: toMicros(2000) }),
        row({ amount: toMicros(-300) }),
      ],
      'EUR',
    );

    expect(fromMicros(flow[0]?.earned ?? toMicros(0))).toBe(2000);
    expect(fromMicros(flow[0]?.spent ?? toMicros(0))).toBe(-300);
    expect(fromMicros(flow[0]?.net ?? toMicros(0))).toBe(1700);
  });

  it('orders months oldest first', () => {
    const flow = cashFlow(
      [
        row({ occurredAt: on(2026, 8, 3) }),
        row({ occurredAt: on(2026, 6, 3) }),
        row({ occurredAt: on(2026, 7, 3) }),
      ],
      'EUR',
    );

    expect(flow.map((month) => month.month)).toEqual([
      '2026-06',
      '2026-07',
      '2026-08',
    ]);
  });

  it('leaves out transfers and opening balances', () => {
    const flow = cashFlow(
      [
        row({ type: 'transfer', amount: toMicros(-500) }),
        row({ type: 'opening', amount: toMicros(1000) }),
      ],
      'EUR',
    );

    expect(flow).toEqual([]);
  });

  it('reads the month a transaction shows, not the month it is in UTC', () => {
    expect(bucketOf(new Date(2026, 7, 1, 0, 30).toISOString(), 'month')).toBe(
      '2026-08',
    );
  });
});

describe('net worth over time', () => {
  it('carries each month forward into the next', () => {
    const points = netWorthOverTime(
      [
        row({
          type: 'income',
          amount: toMicros(1000),
          occurredAt: on(2026, 6, 1),
        }),
        row({ amount: toMicros(-200), occurredAt: on(2026, 7, 1) }),
        row({ amount: toMicros(-100), occurredAt: on(2026, 8, 1) }),
      ],
      'EUR',
    );

    expect(points.map((point) => fromMicros(point.total))).toEqual([
      1000, 800, 700,
    ]);
  });

  it('counts the opening balance, or the line starts from a lie', () => {
    const points = netWorthOverTime(
      [
        row({
          type: 'opening',
          amount: toMicros(5000),
          occurredAt: on(2026, 6, 1),
        }),
        row({ amount: toMicros(-500), occurredAt: on(2026, 7, 1) }),
      ],
      'EUR',
    );

    expect(points.map((point) => fromMicros(point.total))).toEqual([
      5000, 4500,
    ]);
  });

  it('ignores transfers, which move money without changing what it is worth', () => {
    const points = netWorthOverTime(
      [
        row({
          type: 'opening',
          amount: toMicros(100),
          occurredAt: on(2026, 6, 1),
        }),
        row({
          type: 'transfer',
          amount: toMicros(-90),
          occurredAt: on(2026, 7, 1),
        }),
      ],
      'EUR',
    );

    expect(points.map((point) => fromMicros(point.total))).toEqual([100]);
  });

  it('has no line to draw without transactions', () => {
    expect(netWorthOverTime([], 'EUR')).toEqual([]);
  });
});

describe('a bucket', () => {
  const at = new Date(2026, 7, 12, 10).toISOString();

  it('is the day itself, by the day', () => {
    expect(bucketOf(at, 'day')).toBe('2026-08-12');
  });

  it('is the Monday that opens the week', () => {
    expect(bucketOf(at, 'week')).toBe('2026-08-10');
  });

  it('carries a week back across the turn of a month', () => {
    expect(bucketOf(new Date(2026, 7, 2, 10).toISOString(), 'week')).toBe(
      '2026-07-27',
    );
  });

  it('is the month, and the year', () => {
    expect(bucketOf(at, 'month')).toBe('2026-08');
    expect(bucketOf(at, 'year')).toBe('2026');
  });

  it('sorts as text however it was made', () => {
    const days = ['2026-08-10', '2026-07-27', '2026-08-03'];

    expect([...days].sort()).toEqual([
      '2026-07-27',
      '2026-08-03',
      '2026-08-10',
    ]);
  });

  it('groups a week of spending into one column', () => {
    const flow = cashFlow(
      [
        row({ occurredAt: on(2026, 8, 10), amount: toMicros(-10) }),
        row({ occurredAt: on(2026, 8, 12), amount: toMicros(-20) }),
      ],
      'EUR',
      'week',
    );

    expect(flow).toHaveLength(1);
    expect(fromMicros(flow[0]?.spent ?? toMicros(0))).toBe(-30);
  });
});

describe('the height the line hangs at', () => {
  it('starts from what was carried into the period', () => {
    const points = netWorthOverTime(
      [row({ amount: toMicros(-300), occurredAt: on(2026, 8, 5) })],
      'EUR',
      'month',
      Number(toMicros(12_000)),
    );

    expect(fromMicros(points[0]?.total ?? toMicros(0))).toBe(11_700);
  });

  it('still keeps the shape it had', () => {
    const rows = [
      row({
        type: 'income',
        amount: toMicros(1000),
        occurredAt: on(2026, 7, 1),
      }),
      row({ amount: toMicros(-300), occurredAt: on(2026, 8, 1) }),
    ];

    const bare = netWorthOverTime(rows, 'EUR');
    const seeded = netWorthOverTime(
      rows,
      'EUR',
      'month',
      Number(toMicros(12_000)),
    );

    expect(
      fromMicros(seeded[1]?.total ?? toMicros(0)) -
        fromMicros(seeded[0]?.total ?? toMicros(0)),
    ).toBe(
      fromMicros(bare[1]?.total ?? toMicros(0)) -
        fromMicros(bare[0]?.total ?? toMicros(0)),
    );
  });

  it('starts from nothing when nothing was carried in', () => {
    const points = netWorthOverTime(
      [
        row({
          type: 'income',
          amount: toMicros(700),
          occurredAt: on(2026, 8, 5),
        }),
      ],
      'EUR',
    );

    expect(fromMicros(points[0]?.total ?? toMicros(0))).toBe(700);
  });
});

describe('fees in net worth', () => {
  it('takes every fee away, a transfer fee included', () => {
    const points = netWorthOverTime(
      [
        row({
          type: 'income',
          amount: toMicros(1000),
          fee: toMicros(50),
          feeCurrency: 'EUR',
          feeFxRate: 1,
        }),
        row({
          type: 'transfer',
          amount: toMicros(-300),
          fee: toMicros(2),
          feeCurrency: 'USD',
          feeFxRate: 0.5,
        }),
      ],
      'EUR',
    );

    expect(points.map((point) => fromMicros(point.total))).toEqual([949]);
  });
});
