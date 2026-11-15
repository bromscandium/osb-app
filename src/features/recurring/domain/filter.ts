import type { RecurrenceFrequency } from '@/lib/db';

export type RecurringKind = 'expense' | 'income';

export interface RecurringFilter {
  periods: RecurrenceFrequency[];
  minAmount: number | null;
  maxAmount: number | null;
  types: RecurringKind[];
  accountIds: string[];
  categoryIds: string[];
}

export interface RecurringFacts {
  frequency: RecurrenceFrequency;
  type: string;
  accountId: string;
  categoryId: string | null;
  baseAmount: number;
}

export const emptyRecurringFilter = (): RecurringFilter => ({
  periods: [],
  minAmount: null,
  maxAmount: null,
  types: [],
  accountIds: [],
  categoryIds: [],
});

const within = (amount: number, filter: RecurringFilter): boolean =>
  (filter.minAmount === null || amount >= filter.minAmount) &&
  (filter.maxAmount === null || amount <= filter.maxAmount);

const picked = <T>(chosen: readonly T[], value: T): boolean =>
  chosen.length === 0 || chosen.includes(value);

export const matchesRecurring = (
  facts: RecurringFacts,
  filter: RecurringFilter,
): boolean =>
  picked(filter.periods, facts.frequency) &&
  picked<string>(filter.types, facts.type) &&
  picked(filter.accountIds, facts.accountId) &&
  (filter.categoryIds.length === 0 ||
    (facts.categoryId !== null &&
      filter.categoryIds.includes(facts.categoryId))) &&
  within(Math.abs(facts.baseAmount), filter);

export const recurringFilterCount = (filter: RecurringFilter): number =>
  [
    filter.periods.length > 0,
    filter.minAmount !== null || filter.maxAmount !== null,
    filter.types.length > 0,
    filter.accountIds.length > 0,
    filter.categoryIds.length > 0,
  ].filter(Boolean).length;
