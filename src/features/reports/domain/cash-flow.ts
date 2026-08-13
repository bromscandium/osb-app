import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import { dayOf, localDay } from '@/lib/time';
import type { CategoryRow } from '@/features/calendar/domain/by-category';

export interface MonthFlow {
  month: string;
  earned: Micros;
  spent: Micros;
  net: Micros;
}

export const grains = ['day', 'week', 'month', 'year'] as const;
export type Grain = (typeof grains)[number];

const mondayOf = (day: string): string => {
  const date = new Date(`${day}T00:00:00`);
  const weekday = (date.getDay() + 6) % 7;

  date.setDate(date.getDate() - weekday);

  return localDay(date);
};

/**
 * The label a transaction is filed under. A week is named by the Monday that
 * opens it, so weeks sort the same way days and months do — as text.
 */
export const bucketOf = (isoTimestamp: string, grain: Grain): string => {
  const day = dayOf(isoTimestamp);

  if (grain === 'day') return day;
  if (grain === 'week') return mondayOf(day);

  return grain === 'month' ? day.slice(0, 7) : day.slice(0, 4);
};

export const monthOf = (isoTimestamp: string): string =>
  bucketOf(isoTimestamp, 'month');

/**
 * Income against spending, month by month, in the money the ledger is kept in.
 * Transfers move money without earning or spending it, and an opening balance
 * is not a month's doing, so neither counts.
 */
export const cashFlow = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  grain: Grain = 'month',
): MonthFlow[] => {
  const months = new Map<string, { earned: number; spent: number }>();

  for (const row of rows) {
    if (row.type !== 'expense' && row.type !== 'income') continue;

    const month = bucketOf(row.occurredAt, grain);
    const current = months.get(month) ?? { earned: 0, spent: 0 };
    const amount = Number(baseAmount(row, baseCurrency));

    if (row.type === 'income') current.earned += amount;
    else current.spent += amount;

    months.set(month, current);
  }

  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, totals]) => ({
      month,
      earned: microsFromRaw(totals.earned),
      spent: microsFromRaw(totals.spent),
      net: microsFromRaw(totals.earned + totals.spent),
    }));
};

export interface NetWorthPoint {
  month: string;
  total: Micros;
}

/**
 * What everything was worth at the end of each month, carried forward. An
 * opening balance counts here — it is where an account started, and leaving it
 * out draws a line that begins at zero and lies about every point after it.
 */
export const netWorthOverTime = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  grain: Grain = 'month',
): NetWorthPoint[] => {
  const months = new Map<string, number>();

  for (const row of rows) {
    if (row.type === 'transfer') continue;

    const month = bucketOf(row.occurredAt, grain);
    const amount = Number(baseAmount(row, baseCurrency));

    months.set(month, (months.get(month) ?? 0) + amount);
  }

  let running = 0;

  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => {
      running += amount;

      return { month, total: microsFromRaw(running) };
    });
};
