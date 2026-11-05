import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount, feeInBase } from '@/lib/money/base-amount';
import { dayOf, localDay, startOfWeek } from '@/lib/time';
import type { CategoryRow } from '@/features/calendar/domain/by-category';

export interface MonthFlow {
  month: string;
  earned: Micros;
  spent: Micros;
  net: Micros;
}

export const grains = ['day', 'week', 'month', 'year'] as const;
export type Grain = (typeof grains)[number];

export const bucketOf = (isoTimestamp: string, grain: Grain): string => {
  const day = dayOf(isoTimestamp);

  if (grain === 'day') return day;
  if (grain === 'week')
    return localDay(startOfWeek(new Date(`${day}T00:00:00`)));

  return grain === 'month' ? day.slice(0, 7) : day.slice(0, 4);
};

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

export const netWorthOverTime = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  grain: Grain = 'month',
  carriedIn = 0,
): NetWorthPoint[] => {
  const months = new Map<string, number>();

  for (const row of rows) {
    const fee = Number(feeInBase(row, baseCurrency));

    if (row.type === 'transfer' && fee === 0) continue;

    const month = bucketOf(row.occurredAt, grain);
    const amount =
      (row.type === 'transfer' ? 0 : Number(baseAmount(row, baseCurrency))) -
      fee;

    months.set(month, (months.get(month) ?? 0) + amount);
  }

  let running = carriedIn;

  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => {
      running += amount;

      return { month, total: microsFromRaw(running) };
    });
};
