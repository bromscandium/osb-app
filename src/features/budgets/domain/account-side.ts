import type { BudgetPeriod } from '@/lib/db';

export interface AccountSideSource {
  accountId: string | null;
  accountName: string | null;
  accountIcon?: string | null;
  accountColor?: string | null;
}

export const accountSide = (source: AccountSideSource, everyAccount: string) =>
  source.accountId
    ? {
        name: source.accountName ?? everyAccount,
        icon: source.accountIcon ?? null,
        color: source.accountColor ?? null,
      }
    : { name: everyAccount, icon: 'Wallet', color: null };

export const periodKey = (period: BudgetPeriod, endsOn: string | null) =>
  endsOn
    ? ('budgets.runsBetween' as const)
    : (`budgets.periods.${period}` as const);
