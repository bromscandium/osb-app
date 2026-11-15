import type { BudgetPeriod } from '@/lib/db';
import { startOfDay, startOfWeek } from '@/lib/time';

export interface Window {
  from: Date;
  to: Date;
}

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

export const outflow = (spent: number): number => Math.max(0, -spent);

export const budgetProgress = (spent: number, amount: number): number =>
  amount === 0 ? 0 : outflow(spent) / Math.abs(amount);

export const remainingAmount = (spent: number, amount: number): number =>
  Math.abs(amount) - outflow(spent);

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

export const availableLimit = (input: RolloverInput): number => {
  if (!input.rollover) return input.limit;

  return input.limit + (input.limit - outflow(input.spentBefore));
};

export interface BudgetSpan {
  period: BudgetPeriod;
  startsOn: string;
  endsOn: string | null;
}

export const windowFor = (span: BudgetSpan, today: Date): Window => {
  if (!span.endsOn) return budgetWindow(span.period, today);

  const from = new Date(`${span.startsOn.slice(0, 10)}T00:00:00`);
  const to = new Date(`${span.endsOn.slice(0, 10)}T00:00:00`);

  return { from: startOfDay(from), to: endOfDay(to) };
};

const windowBefore = (current: Window): Window => {
  const to = new Date(current.from.getTime() - 1);
  const from = new Date(
    to.getTime() - (current.to.getTime() - current.from.getTime()),
  );

  return { from: startOfDay(from), to };
};

export const previousWindowFor = (span: BudgetSpan, today: Date): Window =>
  span.endsOn
    ? windowBefore(windowFor(span, today))
    : previousWindow(span.period, today);
