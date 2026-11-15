import type { BudgetPeriod } from '@/lib/db';

export type BudgetSpanChoice = BudgetPeriod | 'custom';

export interface BudgetFilter {
  periods: BudgetSpanChoice[];
  categoryIds: string[];
  accountIds: string[];
  minAmount: number | null;
  maxAmount: number | null;
}

export interface BudgetFacts {
  period: BudgetPeriod;
  endsOn: string | null;
  categoryId: string | null;
  accountId: string | null;
  baseLimit: number;
}

export const emptyBudgetFilter = (): BudgetFilter => ({
  periods: [],
  categoryIds: [],
  accountIds: [],
  minAmount: null,
  maxAmount: null,
});

const picked = <T>(chosen: readonly T[], value: T): boolean =>
  chosen.length === 0 || chosen.includes(value);

const within = (amount: number, filter: BudgetFilter): boolean =>
  (filter.minAmount === null || amount >= filter.minAmount) &&
  (filter.maxAmount === null || amount <= filter.maxAmount);

export const matchesBudget = (
  facts: BudgetFacts,
  filter: BudgetFilter,
): boolean =>
  picked<BudgetSpanChoice>(
    filter.periods,
    facts.endsOn ? 'custom' : facts.period,
  ) &&
  (filter.categoryIds.length === 0 ||
    (facts.categoryId !== null &&
      filter.categoryIds.includes(facts.categoryId))) &&
  (filter.accountIds.length === 0 ||
    (facts.accountId !== null &&
      filter.accountIds.includes(facts.accountId))) &&
  within(Math.abs(facts.baseLimit), filter);

export const budgetFilterCount = (filter: BudgetFilter): number =>
  [
    filter.periods.length > 0,
    filter.categoryIds.length > 0,
    filter.accountIds.length > 0,
    filter.minAmount !== null || filter.maxAmount !== null,
  ].filter(Boolean).length;
