import { type Micros } from '@/lib/money';
import { dayOf } from '@/lib/time';
import { totalInBase } from '@/lib/money/base-amount';
import type { TransactionType } from '@/lib/db/schema/transactions';

export interface TransactionRow {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  fxRate: number;
  occurredAt: string;
  note: string | null;
  accountName: string | null;
  categoryName: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  itemsLine: string | null;
}

export interface DaySection<Row extends TransactionRow = TransactionRow> {
  key: string;
  date: string;
  total: Micros;
  count: number;
  data: Row[];
}

export const dayKey = dayOf;

const byNewestFirst = (a: TransactionRow, b: TransactionRow): number =>
  b.occurredAt.localeCompare(a.occurredAt);

export const groupByDay = <Row extends TransactionRow>(
  rows: readonly Row[],
  baseCurrency: string,
): DaySection<Row>[] => {
  const byDay = new Map<string, Row[]>();

  for (const row of rows) {
    const key = dayKey(row.occurredAt);
    const bucket = byDay.get(key) ?? [];
    bucket.push(row);
    byDay.set(key, bucket);
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, data]) => ({
      key,
      date: key,
      total: totalInBase(
        data.filter((row) => row.type !== 'opening' && row.type !== 'transfer'),
        baseCurrency,
      ),
      count: data.length,
      data: [...data].sort(byNewestFirst),
    }));
};

export const dayHeading = (locale: string) => {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
  });

  return (day: string): string => {
    const at = new Date(`${day}T00:00:00`);

    return `${weekday.format(at)}, ${date.format(at)}`;
  };
};
