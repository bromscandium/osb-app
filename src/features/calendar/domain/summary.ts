import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { SearchableRow } from '@/features/transactions/domain/filter';
import { dayOf, localDay } from '@/lib/time';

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

    const key = dayOf(row.occurredAt);
    const counts = row.type !== 'transfer';
    const current = byDay.get(key) ?? {
      total: microsFromRaw(0),
      count: 0,
      kinds: new Set<string>(),
    };

    current.kinds.add(row.type);

    byDay.set(key, {
      total: microsFromRaw(
        current.total + (counts ? Number(baseAmount(row, baseCurrency)) : 0),
      ),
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
  const prefix = localDay(month).slice(0, 7);
  let total = 0;

  for (const [day, summary] of summaries) {
    if (day.startsWith(prefix)) total += summary.total;
  }

  return microsFromRaw(total);
};

export const rowsInRange = (
  rows: readonly SearchableRow[],
  fromKey: string,
  toKey: string,
): SearchableRow[] =>
  rows
    .filter((row) => row.type !== 'opening')
    .filter((row) => {
      const key = dayOf(row.occurredAt);
      return key >= fromKey && key <= toKey;
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
