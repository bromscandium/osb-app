import { microsFromRaw, type Micros } from '@/lib/money';
import type { SearchableRow } from '@/features/transactions/filter';
import { isoDay } from './month';

export interface DaySummary {
  total: Micros;
  count: number;
}

/**
 * Opening balances are excluded, for the same reason the daily total on the
 * list excludes them: they are not activity, and they dwarf everything else.
 */
export const summariseByDay = (
  rows: readonly SearchableRow[],
): Map<string, DaySummary> => {
  const byDay = new Map<string, DaySummary>();

  for (const row of rows) {
    if (row.type === 'opening') continue;

    const key = row.occurredAt.slice(0, 10);
    const current = byDay.get(key) ?? { total: microsFromRaw(0), count: 0 };

    byDay.set(key, {
      total: microsFromRaw(current.total + row.amount),
      count: current.count + 1,
    });
  }

  return byDay;
};

export const monthTotal = (
  summaries: ReadonlyMap<string, DaySummary>,
  month: Date,
): Micros => {
  const prefix = isoDay(month).slice(0, 7);
  let total = 0;

  for (const [day, summary] of summaries) {
    if (day.startsWith(prefix)) total += summary.total;
  }

  return microsFromRaw(total);
};

export const rowsForDay = (
  rows: readonly SearchableRow[],
  day: string,
): SearchableRow[] =>
  rows
    .filter((row) => row.occurredAt.slice(0, 10) === day)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
