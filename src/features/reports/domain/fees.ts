import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { TransactionType } from '@/lib/db/schema/transactions';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface FeeRow {
  type: TransactionType;
  accountId: string;
  accountName?: string | null;
  currency: string;
  fee?: number | null;
  feeCurrency?: string | null;
  feeFxRate?: number | null;
}

export interface FeeTotal {
  key: string;
  name: string;
  count: number;
  total: Micros;
}

export interface FeeTypeTotal {
  key: TransactionType;
  titleKey: TranslationKey;
  count: number;
  total: Micros;
}

export interface FeeReport {
  total: Micros;
  byAccount: FeeTotal[];
  byType: FeeTypeTotal[];
}

const TYPE_TITLES: Record<TransactionType, TranslationKey> = {
  expense: 'transactions.type.expense',
  income: 'transactions.type.income',
  transfer: 'transactions.type.transfer',
  opening: 'transactions.type.opening',
  correction: 'transactions.type.correction',
};

export const feeInBase = (row: FeeRow, baseCurrency: string): number => {
  if (row.fee == null || row.fee === 0) return 0;

  return Math.abs(
    Number(
      baseAmount(
        {
          amount: row.fee,
          currency: row.feeCurrency ?? row.currency,
          fxRate: row.feeFxRate ?? 1,
        },
        baseCurrency,
      ),
    ),
  );
};

const byTotal = <T extends { total: Micros }>(a: T, b: T): number =>
  Number(b.total) - Number(a.total);

export const feeReport = (
  rows: readonly FeeRow[],
  baseCurrency: string,
): FeeReport => {
  const accounts = new Map<
    string,
    { name: string; count: number; total: number }
  >();
  const types = new Map<TransactionType, { count: number; total: number }>();
  let total = 0;

  for (const row of rows) {
    const fee = feeInBase(row, baseCurrency);
    if (fee === 0) continue;

    total += fee;

    const account = accounts.get(row.accountId) ?? {
      name: row.accountName ?? '',
      count: 0,
      total: 0,
    };
    account.count += 1;
    account.total += fee;
    accounts.set(row.accountId, account);

    const type = types.get(row.type) ?? { count: 0, total: 0 };
    type.count += 1;
    type.total += fee;
    types.set(row.type, type);
  }

  return {
    total: microsFromRaw(total),
    byAccount: [...accounts.entries()]
      .map(([key, entry]) => ({
        key,
        name: entry.name,
        count: entry.count,
        total: microsFromRaw(entry.total),
      }))
      .sort(byTotal),
    byType: [...types.entries()]
      .map(([key, entry]) => ({
        key,
        titleKey: TYPE_TITLES[key],
        count: entry.count,
        total: microsFromRaw(entry.total),
      }))
      .sort(byTotal),
  };
};
