import { microsFromRaw, type Micros } from '@/lib/money';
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
  payeeName: string | null;
}

export interface DaySection<Row extends TransactionRow = TransactionRow> {
  key: string;
  date: string;
  total: Micros;
  data: Row[];
}

export const dayKey = (isoTimestamp: string): string =>
  isoTimestamp.slice(0, 10);

const byNewestFirst = (a: TransactionRow, b: TransactionRow): number =>
  b.occurredAt.localeCompare(a.occurredAt);

export const groupByDay = <Row extends TransactionRow>(
  rows: readonly Row[],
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
      total: microsFromRaw(
        data.reduce(
          (sum, row) => (row.type === 'opening' ? sum : sum + row.amount),
          0,
        ),
      ),
      data: [...data].sort(byNewestFirst),
    }));
};

export const signedAmountTone = (
  type: TransactionType,
): 'income' | 'expense' | 'transfer' | 'muted' => {
  switch (type) {
    case 'income':
      return 'income';
    case 'expense':
      return 'expense';
    case 'transfer':
      return 'transfer';
    default:
      return 'muted';
  }
};
