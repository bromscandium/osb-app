import { describe, expect, it } from 'bun:test';

import {
  datePeriods,
  isPeriodActive,
  resolvePeriod,
} from '@/features/transactions/domain/period';
import {
  ALL_TAB_NAMES,
  canHide,
  canShow,
  DEFAULT_VISIBLE_TABS,
  MAX_VISIBLE_TABS,
  MIN_VISIBLE_TABS,
  moveTab,
  normaliseTabConfig,
  TAB_DEFINITIONS,
  toggleTab,
} from '@/config/tab-config';
import {
  rowsInRange,
  summariseByDay,
  periodTotal,
} from '@/features/calendar/domain/summary';
import { fromMicros, toMicros } from '@/lib/money';
import type { SearchableRow } from '@/features/transactions/domain/filter';
import { searchableRow } from '../../fixtures/transactions';

const TODAY = new Date(2026, 7, 15, 12, 0, 0);

const local = (iso: string | null) => new Date(iso ?? '');

describe('resolvePeriod', () => {
  it('leaves the range open for "any time"', () => {
    expect(resolvePeriod('all', TODAY)).toEqual({ from: null, to: null });
  });

  it('covers the whole of this month', () => {
    const range = resolvePeriod('thisMonth', TODAY);

    expect(local(range.from).getDate()).toBe(1);
    expect(local(range.from).getMonth()).toBe(7);
    expect(local(range.to).getDate()).toBe(31);
    expect(local(range.to).getMonth()).toBe(7);
  });

  it('covers the whole of last month', () => {
    const range = resolvePeriod('lastMonth', TODAY);

    expect(local(range.from).getMonth()).toBe(6);
    expect(local(range.from).getDate()).toBe(1);
    expect(local(range.to).getMonth()).toBe(6);
    expect(local(range.to).getDate()).toBe(31);
  });

  it('spans exactly 30 days including today', () => {
    const range = resolvePeriod('last30', TODAY);
    const days =
      (local(range.to).getTime() - local(range.from).getTime()) / 86_400_000;

    expect(Math.round(days)).toBe(30);
  });

  it('covers the calendar year', () => {
    const range = resolvePeriod('thisYear', TODAY);

    expect(local(range.from).getMonth()).toBe(0);
    expect(local(range.from).getDate()).toBe(1);
    expect(local(range.to).getMonth()).toBe(11);
    expect(local(range.to).getDate()).toBe(31);
  });

  it('returns the custom range verbatim', () => {
    const custom = { from: 'a', to: 'b' };
    expect(resolvePeriod('custom', TODAY, custom)).toEqual(custom);
  });

  it('resolves relative to the day it is asked, not when it was chosen', () => {
    const august = resolvePeriod('thisMonth', new Date(2026, 7, 15));
    const september = resolvePeriod('thisMonth', new Date(2026, 8, 15));

    expect(august.from).not.toBe(september.from);
  });

  it('treats every period except "all" as active', () => {
    for (const period of datePeriods) {
      expect(isPeriodActive(period)).toBe(period !== 'all');
    }
  });
});

describe('tab configuration', () => {
  it('defaults to a sensible set within the limits', () => {
    expect(DEFAULT_VISIBLE_TABS.length).toBeLessThanOrEqual(MAX_VISIBLE_TABS);
    expect(DEFAULT_VISIBLE_TABS.length).toBeGreaterThanOrEqual(
      MIN_VISIBLE_TABS,
    );

    for (const name of DEFAULT_VISIBLE_TABS) {
      expect(ALL_TAB_NAMES).toContain(name);
    }
  });

  it('repairs a stored list rather than trusting it', () => {
    expect(normaliseTabConfig(['nonsense', 'calendar'])).toEqual([
      'index',
      'calendar',
    ]);
  });

  it('reinstates the required tab even if it was removed', () => {
    expect(normaliseTabConfig(['calendar'])).toContain('index');
  });

  it('drops duplicates and caps the length', () => {
    expect(normaliseTabConfig(['index', 'index', 'calendar'])).toEqual([
      'index',
      'calendar',
    ]);
    expect(
      normaliseTabConfig([...ALL_TAB_NAMES, ...ALL_TAB_NAMES]).length,
    ).toBe(Math.min(ALL_TAB_NAMES.length, MAX_VISIBLE_TABS));
  });

  it('never leaves the app with no tabs', () => {
    expect(normaliseTabConfig([]).length).toBeGreaterThan(0);
  });

  it('refuses to hide the required tab', () => {
    const required = TAB_DEFINITIONS.find((tab) => tab.required)?.name ?? '';
    const visible = ['index', 'calendar', 'budgets'];

    expect(canHide(required, visible)).toBe(false);
    expect(toggleTab(visible, required)).toEqual(visible);
  });

  it('lets transactions stand alone', () => {
    expect(canHide('calendar', ['index', 'calendar'])).toBe(true);
    expect(toggleTab(['index', 'calendar'], 'calendar')).toEqual(['index']);
  });

  it('refuses to exceed the maximum', () => {
    const full = Array.from(
      { length: MAX_VISIBLE_TABS },
      (_, index) => ALL_TAB_NAMES[index] ?? `filler-${index}`,
    );

    expect(canShow(full)).toBe(false);
    expect(toggleTab(full, 'anything')).toEqual(full);
  });

  it('moves a tab within the list and stops at the ends', () => {
    const visible = ['index', 'calendar', 'budgets'];

    expect(moveTab(visible, 'calendar', -1)).toEqual([
      'calendar',
      'index',
      'budgets',
    ]);
    expect(moveTab(visible, 'index', -1)).toEqual(visible);
    expect(moveTab(visible, 'budgets', 1)).toEqual(visible);
  });

  it('ignores a move for a tab that is not shown', () => {
    expect(moveTab(['index'], 'reports', 1)).toEqual(['index']);
  });
});

const base = searchableRow.params({
  id: 'tx',
  amount: toMicros(-10),
  occurredAt: '2026-08-03T10:00:00.000Z',
  accountName: 'Cash',
  categoryName: null,
  itemsLine: null,
  accountId: 'a',
  categoryId: null,
});

const row = (overrides: Partial<SearchableRow>): SearchableRow =>
  base.build(overrides);

describe('calendar summaries', () => {
  const rows = [
    row({
      id: 'a',
      occurredAt: '2026-08-03T10:00:00.000Z',
      amount: toMicros(-10),
    }),
    row({
      id: 'b',
      occurredAt: '2026-08-03T18:00:00.000Z',
      amount: toMicros(-5),
    }),
    row({
      id: 'c',
      occurredAt: '2026-08-04T10:00:00.000Z',
      amount: toMicros(20),
    }),
    row({
      id: 'd',
      occurredAt: '2026-08-05T10:00:00.000Z',
      amount: toMicros(9999),
      type: 'opening',
    }),
  ];

  const summaries = summariseByDay(rows, 'UAH');

  it('totals and counts each day', () => {
    expect(summaries.get('2026-08-03')?.count).toBe(2);
    expect(fromMicros(summaries.get('2026-08-03')?.total ?? toMicros(0))).toBe(
      -15,
    );
  });

  it('excludes opening balances, as the list does', () => {
    expect(summaries.has('2026-08-05')).toBe(false);
  });

  it('sums only the days of the chosen period', () => {
    expect(fromMicros(periodTotal(summaries, '2026-08-01', '2026-08-31'))).toBe(
      5,
    );
    expect(fromMicros(periodTotal(summaries, '2026-08-03', '2026-08-03'))).toBe(
      -15,
    );
    expect(fromMicros(periodTotal(summaries, '2026-09-01', '2026-09-30'))).toBe(
      0,
    );
  });

  it('returns a day newest first', () => {
    expect(
      rowsInRange(rows, '2026-08-03', '2026-08-03').map((row) => row.id),
    ).toEqual(['b', 'a']);
  });

  it('returns nothing for a day with no activity', () => {
    expect(rowsInRange(rows, '2026-01-01', '2026-01-01')).toEqual([]);
  });
});

describe('a day total', () => {
  it('leaves a transfer out, which moves money without spending it', () => {
    const summaries = summariseByDay(
      [
        row({
          id: 'a',
          occurredAt: new Date(2026, 7, 3, 12).toISOString(),
          amount: toMicros(-20),
        }),
        row({
          id: 'b',
          occurredAt: new Date(2026, 7, 3, 13).toISOString(),
          amount: toMicros(-1000),
          type: 'transfer',
        }),
      ],
      'UAH',
    );

    const day = summaries.get('2026-08-03');

    expect(fromMicros(day?.total ?? toMicros(0))).toBe(-20);
    expect(day?.count).toBe(2);
  });
});
