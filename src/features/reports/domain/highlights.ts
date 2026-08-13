import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { CategoryRow } from '@/features/calendar/domain/by-category';

export const TOP_CATEGORIES = 3;
export const TOP_EXPENSES = 3;

export interface NamedTotal {
  key: string;
  name: string;
  icon: string | null;
  color: string | null;
  total: Micros;
}

export interface Highlights {
  spent: Micros;
  spentBefore: Micros;
  change: Micros;
  ratio: number | null;
  categories: NamedTotal[];
  expenses: NamedTotal[];
}

const isSpending = (row: CategoryRow): boolean => row.type === 'expense';

const spentIn = (rows: readonly CategoryRow[], baseCurrency: string): number =>
  rows
    .filter(isSpending)
    .reduce((total, row) => total + Number(baseAmount(row, baseCurrency)), 0);

const byCategory = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  uncategorised: string,
): NamedTotal[] => {
  const totals = new Map<string, NamedTotal>();

  for (const row of rows.filter(isSpending)) {
    const key = row.categoryId ?? 'uncategorised';
    const current = totals.get(key) ?? {
      key,
      name: row.categoryName ?? uncategorised,
      icon: row.categoryIcon ?? null,
      color: row.categoryColor ?? null,
      total: microsFromRaw(0),
    };

    totals.set(key, {
      ...current,
      total: microsFromRaw(current.total + baseAmount(row, baseCurrency)),
    });
  }

  return [...totals.values()]
    .sort((a, b) => a.total - b.total)
    .slice(0, TOP_CATEGORIES);
};

const largest = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  unnamed: string,
): NamedTotal[] =>
  rows
    .filter(isSpending)
    .map((row) => ({
      key: row.id,
      name: row.payeeName ?? row.categoryName ?? row.note ?? unnamed,
      icon: row.categoryIcon ?? null,
      color: row.categoryColor ?? null,
      total: baseAmount(row, baseCurrency),
    }))
    .sort((a, b) => a.total - b.total)
    .slice(0, TOP_EXPENSES);

/**
 * What the month is worth saying out loud: how much left, whether that is more
 * than last time, where most of it went, and the few payments that dwarf the
 * rest.
 */
export const highlightsOf = (
  rows: readonly CategoryRow[],
  before: readonly CategoryRow[],
  baseCurrency: string,
  labels: { uncategorised: string; unnamed: string },
): Highlights => {
  const spent = spentIn(rows, baseCurrency);
  const spentBefore = spentIn(before, baseCurrency);

  return {
    spent: microsFromRaw(spent),
    spentBefore: microsFromRaw(spentBefore),
    change: microsFromRaw(spent - spentBefore),
    ratio: spentBefore === 0 ? null : Math.abs(spent / spentBefore) - 1,
    categories: byCategory(rows, baseCurrency, labels.uncategorised),
    expenses: largest(rows, baseCurrency, labels.unnamed),
  };
};
