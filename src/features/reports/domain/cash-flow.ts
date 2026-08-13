import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import { dayOf } from '@/lib/time';
import type { CategoryRow } from '@/features/calendar/domain/by-category';

export interface MonthFlow {
  month: string;
  earned: Micros;
  spent: Micros;
  net: Micros;
}

export const monthOf = (isoTimestamp: string): string =>
  dayOf(isoTimestamp).slice(0, 7);

/**
 * Income against spending, month by month, in the money the ledger is kept in.
 * Transfers move money without earning or spending it, and an opening balance
 * is not a month's doing, so neither counts.
 */
export const cashFlow = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
): MonthFlow[] => {
  const months = new Map<string, { earned: number; spent: number }>();

  for (const row of rows) {
    if (row.type !== 'expense' && row.type !== 'income') continue;

    const month = monthOf(row.occurredAt);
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
): NetWorthPoint[] => {
  const months = new Map<string, number>();

  for (const row of rows) {
    if (row.type === 'transfer') continue;

    const month = monthOf(row.occurredAt);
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
