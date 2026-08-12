import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { SearchableRow } from '@/features/transactions/domain/filter';

export const calendarViews = ['time', 'category'] as const;
export type CalendarView = (typeof calendarViews)[number];

export interface CategoryRow extends SearchableRow {
  categoryIcon?: string | null;
  categoryColor?: string | null;
}

export interface CategoryTotal {
  key: string;
  name: string;
  icon: string | null;
  color: string | null;
  total: Micros;
  count: number;
  rows: CategoryRow[];
}

export interface CategorySection {
  key: 'expense' | 'income';
  data: CategoryTotal[];
}

const gather = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  uncategorised: string,
): Map<string, CategoryTotal> => {
  const byCategory = new Map<string, CategoryTotal>();

  for (const row of rows) {
    const key = row.categoryId ?? 'uncategorised';
    const current = byCategory.get(key) ?? {
      key,
      name: row.categoryName ?? uncategorised,
      icon: row.categoryIcon ?? null,
      color: row.categoryColor ?? null,
      total: microsFromRaw(0),
      count: 0,
      rows: [],
    };

    byCategory.set(key, {
      ...current,
      total: microsFromRaw(current.total + baseAmount(row, baseCurrency)),
      count: current.count + 1,
      rows: [...current.rows, row],
    });
  }

  return byCategory;
};

export const summariseByCategory = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  uncategorised: string,
): CategorySection[] => {
  const spent = rows.filter((row) => row.type === 'expense');
  const earned = rows.filter((row) => row.type === 'income');

  const expenses = [
    ...gather(spent, baseCurrency, uncategorised).values(),
  ].sort((a, b) => a.total - b.total || a.name.localeCompare(b.name));

  const income = [...gather(earned, baseCurrency, uncategorised).values()].sort(
    (a, b) => b.total - a.total || a.name.localeCompare(b.name),
  );

  return [
    { key: 'expense', data: expenses },
    { key: 'income', data: income },
  ].filter((section) => section.data.length > 0) as CategorySection[];
};
