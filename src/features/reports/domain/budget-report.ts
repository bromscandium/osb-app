import type { BudgetPeriod } from '@/lib/db';
import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { convertMicros, microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';

export interface BudgetLine {
  period: BudgetPeriod;
  endsOn: string | null;
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  accountId: string | null;
  accountName: string | null;
  accountIcon: string | null;
  accountColor: string | null;
  limit: Micros;
  spent: Micros;
}

export interface BudgetSetting {
  name?: string | null;
  period: BudgetPeriod;
  endsOn: string | null;
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  accountId: string | null;
  accountName: string | null;
  accountIcon?: string | null;
  accountColor?: string | null;
  amount: number;
  currency: string;
}

export const countsAgainst = (
  setting: Pick<BudgetSetting, 'categoryId' | 'accountId'>,
  row: Pick<CategoryRow, 'type' | 'categoryId' | 'accountId'>,
): boolean =>
  row.type === 'expense' &&
  (setting.categoryId === null || row.categoryId === setting.categoryId) &&
  (setting.accountId === null || row.accountId === setting.accountId);

const lineName = (setting: BudgetSetting, unnamed: string): string =>
  setting.name?.trim() || (setting.categoryName ?? unnamed);

export const budgetLines = (
  settings: readonly BudgetSetting[],
  rows: readonly CategoryRow[],
  {
    baseCurrency,
    rateTo,
    unnamed,
  }: {
    baseCurrency: string;
    rateTo: (currency: string) => number;
    unnamed: string;
  },
): BudgetLine[] =>
  settings
    .map((setting) => {
      const spent = rows
        .filter((row) => countsAgainst(setting, row))
        .reduce(
          (total, row) => total + Number(baseAmount(row, baseCurrency)),
          0,
        );

      return {
        id: setting.id,
        name: lineName(setting, unnamed),
        icon: setting.categoryIcon,
        color: setting.categoryColor,
        accountId: setting.accountId,
        period: setting.period,
        endsOn: setting.endsOn,
        accountName: setting.accountName,
        accountIcon: setting.accountIcon ?? null,
        accountColor: setting.accountColor ?? null,
        limit: convertMicros(
          microsFromRaw(setting.amount),
          rateTo(setting.currency),
        ),
        spent: microsFromRaw(spent),
      };
    })
    .sort((a, b) => a.spent - b.spent);
