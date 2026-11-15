import { microsFromRaw } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { BudgetState } from './alerts';
import { availableLimit, previousWindowFor, windowFor } from './window';
import type { BudgetSpan } from './window';

export interface BudgetRecord extends BudgetSpan {
  id: string;
  categoryId: string | null;
  accountId: string | null;
  amount: number;
  currency: string;
  rollover: boolean;
  categoryName?: string | null;
  name?: string | null;
}

export interface SpendingRow {
  type: string;
  categoryId: string | null;
  accountId: string;
  occurredAt: string;
  amount: number;
  currency: string;
  fxRate: number;
}

export interface BudgetReading extends BudgetState {
  daysLeft: number;
}

const inside = (from: Date, to: Date, occurredAt: string): boolean => {
  const at = new Date(occurredAt).getTime();

  return at >= from.getTime() && at <= to.getTime();
};

const DAY = 24 * 60 * 60 * 1000;

interface BudgetReadingContext {
  names: (budget: BudgetRecord) => string;
  baseCurrency: string;
  rateTo: (currency: string) => number;
  today: Date;
}

export const readBudgets = (
  budgets: readonly BudgetRecord[],
  rows: readonly SpendingRow[],
  { names, baseCurrency, rateTo, today }: BudgetReadingContext,
): BudgetReading[] =>
  budgets.map((budget) => {
    const window = windowFor(budget, today);
    const before = previousWindowFor(budget, today);

    const mine = rows
      .filter((row) => row.type === 'expense')
      .filter(
        (row) =>
          budget.categoryId === null || row.categoryId === budget.categoryId,
      )
      .filter((row) =>
        budget.accountId ? row.accountId === budget.accountId : true,
      );

    const summed = (from: Date, to: Date) =>
      mine
        .filter((row) => inside(from, to, row.occurredAt))
        .reduce(
          (total, row) => total + Number(baseAmount(row, baseCurrency)),
          0,
        );

    return {
      id: budget.id,
      name: names(budget),
      limit: availableLimit({
        limit: budget.amount * rateTo(budget.currency),
        spentBefore: summed(before.from, before.to),
        rollover: budget.rollover,
      }),
      spent: microsFromRaw(summed(window.from, window.to)),
      daysLeft: Math.max(
        0,
        Math.ceil((window.to.getTime() - today.getTime()) / DAY),
      ),
    };
  });
