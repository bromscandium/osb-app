import type { BudgetPeriod } from '@/lib/db';

export interface Window {
  from: Date;
  to: Date;
}

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const endOfDay = (date: Date): Date =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );

const startOfWeek = (date: Date): Date => {
  const start = startOfDay(date);
  const weekday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - weekday);

  return start;
};

export const budgetWindow = (period: BudgetPeriod, today: Date): Window => {
  switch (period) {
    case 'weekly': {
      const from = startOfWeek(today);
      const to = new Date(from);
      to.setDate(to.getDate() + 6);

      return { from, to: endOfDay(to) };
    }

    case 'quarterly': {
      const quarter = Math.floor(today.getMonth() / 3);
      const from = new Date(today.getFullYear(), quarter * 3, 1);
      const to = new Date(today.getFullYear(), quarter * 3 + 3, 0);

      return { from, to: endOfDay(to) };
    }

    case 'yearly':
      return {
        from: new Date(today.getFullYear(), 0, 1),
        to: endOfDay(new Date(today.getFullYear(), 11, 31)),
      };

    default:
      return {
        from: new Date(today.getFullYear(), today.getMonth(), 1),
        to: endOfDay(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
      };
  }
};

export const windowContains = (window: Window, iso: string): boolean => {
  const at = new Date(iso).getTime();

  return at >= window.from.getTime() && at <= window.to.getTime();
};

export const budgetProgress = (spent: number, amount: number): number =>
  amount === 0 ? 0 : Math.abs(spent) / Math.abs(amount);

export const remainingAmount = (spent: number, amount: number): number =>
  Math.abs(amount) - Math.abs(spent);

export const daysLeft = (window: Window, today: Date): number =>
  Math.max(0, Math.ceil((window.to.getTime() - today.getTime()) / 86_400_000));

export const previousWindow = (period: BudgetPeriod, today: Date): Window => {
  const current = budgetWindow(period, today);
  const before = new Date(current.from);

  before.setDate(before.getDate() - 1);

  return budgetWindow(period, before);
};

export interface RolloverInput {
  limit: number;
  spentBefore: number;
  rollover: boolean;
}

/**
 * What is actually available this period. An unspent remainder carries forward
 * when the budget says so; an overspend carries forward too, because a limit
 * that forgives itself every month is not a limit.
 */
export const availableLimit = (input: RolloverInput): number => {
  if (!input.rollover) return input.limit;

  return Math.max(0, input.limit + (input.limit - Math.abs(input.spentBefore)));
};
