import { describe, expect, it } from 'bun:test';

import {
  datePeriods,
  isPeriodActive,
  resolvePeriod,
} from '@/features/transactions/period';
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
} from '@/features/navigation/tab-config';
import {
  summariseByDay,
  monthTotal,
  rowsForDay,
} from '@/features/calendar/summary';
import { fromMicros, toMicros } from '@/lib/money';
import type { SearchableRow } from '@/features/transactions/filter';

const TODAY = new Date(2026, 7, 15, 12, 0, 0);

// Asserting on the ISO day would depend on the runner's timezone, so the
// local components are checked instead — they round-trip either way.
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
    expect(normaliseTabConfig(['nonsense', 'accounts'])).toEqual([
      'index',
      'accounts',
    ]);
  });

  it('reinstates the required tab even if it was removed', () => {
    expect(normaliseTabConfig(['accounts'])).toContain('index');
  });

  it('drops duplicates and caps the length', () => {
    expect(normaliseTabConfig(['index', 'index', 'accounts'])).toEqual([
      'index',
      'accounts',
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
    const visible = ['index', 'accounts', 'calendar'];

    expect(canHide(required, visible)).toBe(false);
    expect(toggleTab(visible, required)).toEqual(visible);
  });

  it('refuses to drop below the minimum', () => {
    const visible = ['index', 'accounts'];

    expect(canHide('accounts', visible)).toBe(false);
    expect(toggleTab(visible, 'accounts')).toEqual(visible);
  });

  it('refuses to exceed the maximum', () => {
    const full = ALL_TAB_NAMES.slice(0, MAX_VISIBLE_TABS);
    const extra = ALL_TAB_NAMES[MAX_VISIBLE_TABS];

    expect(canShow(full)).toBe(false);
    if (extra) expect(toggleTab(full, extra)).toEqual(full);
  });

  it('moves a tab within the list and stops at the ends', () => {
    const visible = ['index', 'accounts', 'calendar'];

    expect(moveTab(visible, 'accounts', -1)).toEqual([
      'accounts',
      'index',
      'calendar',
    ]);
    expect(moveTab(visible, 'index', -1)).toEqual(visible);
    expect(moveTab(visible, 'calendar', 1)).toEqual(visible);
  });

  it('ignores a move for a tab that is not shown', () => {
    expect(moveTab(['index'], 'reports', 1)).toEqual(['index']);
  });
});

const row = (overrides: Partial<SearchableRow>): SearchableRow => ({
  id: 'tx',
  type: 'expense',
  amount: toMicros(-10),
  currency: 'UAH',
  occurredAt: '2026-08-03T10:00:00.000Z',
  note: null,
  accountName: 'Cash',
  categoryName: null,
  payeeName: null,
  accountId: 'a',
  categoryId: null,
  tagNames: [],
  ...overrides,
});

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

  const summaries = summariseByDay(rows);

  it('totals and counts each day', () => {
    expect(summaries.get('2026-08-03')?.count).toBe(2);
    expect(fromMicros(summaries.get('2026-08-03')?.total ?? toMicros(0))).toBe(
      -15,
    );
  });

  it('excludes opening balances, as the list does', () => {
    expect(summaries.has('2026-08-05')).toBe(false);
  });

  it('sums only the month asked for', () => {
    expect(fromMicros(monthTotal(summaries, new Date(2026, 7, 1)))).toBe(5);
    expect(fromMicros(monthTotal(summaries, new Date(2026, 8, 1)))).toBe(0);
  });

  it('returns a day newest first', () => {
    expect(rowsForDay(rows, '2026-08-03').map((r) => r.id)).toEqual(['b', 'a']);
  });

  it('returns nothing for a day with no activity', () => {
    expect(rowsForDay(rows, '2026-01-01')).toEqual([]);
  });
});
