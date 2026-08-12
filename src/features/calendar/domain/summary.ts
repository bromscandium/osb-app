import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { SearchableRow } from '@/features/transactions/domain/filter';
import { isoDay } from './month';

export interface DaySummary {
  total: Micros;
  count: number;
  kinds: Set<string>;
}

export const summariseByDay = (
  rows: readonly SearchableRow[],
  baseCurrency: string,
): Map<string, DaySummary> => {
  const byDay = new Map<string, DaySummary>();

  for (const row of rows) {
    if (row.type === 'opening') continue;

    const key = row.occurredAt.slice(0, 10);
    const current = byDay.get(key) ?? {
      total: microsFromRaw(0),
      count: 0,
      kinds: new Set<string>(),
    };

    current.kinds.add(row.type);

    byDay.set(key, {
      total: microsFromRaw(current.total + baseAmount(row, baseCurrency)),
      count: current.count + 1,
      kinds: current.kinds,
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

export const rowsInRange = (
  rows: readonly SearchableRow[],
  fromKey: string,
  toKey: string,
): SearchableRow[] =>
  rows
    .filter((row) => row.type !== 'opening')
    .filter((row) => {
      const key = isoDay(new Date(row.occurredAt));
      return key >= fromKey && key <= toKey;
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
