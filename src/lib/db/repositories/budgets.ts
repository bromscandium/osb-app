import { asc, eq } from 'drizzle-orm';

import { accounts, budgets, categories, db, type BudgetPeriod } from '@/lib/db';
import { newId } from '@/lib/id';
import { toMicros } from '@/lib/money';

export const budgetListQuery = () =>
  db
    .select({
      id: budgets.id,
      name: budgets.name,
      categoryId: budgets.categoryId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      accountId: budgets.accountId,
      accountName: accounts.name,
      accountIcon: accounts.icon,
      accountColor: accounts.color,
      amount: budgets.amount,
      currency: budgets.currency,
      period: budgets.period,
      startsOn: budgets.startsOn,
      endsOn: budgets.endsOn,
      rollover: budgets.rollover,
    })
    .from(budgets)
    .leftJoin(categories, eq(budgets.categoryId, categories.id))
    .leftJoin(accounts, eq(budgets.accountId, accounts.id))
    .orderBy(asc(categories.name));

const rolloverOf = (values: BudgetValues) =>
  values.rollover === undefined ? {} : { rollover: values.rollover };

export interface BudgetValues {
  name: string;
  categoryId: string | null;
  accountId: string | null;
  amount: number;
  currency: string;
  period: BudgetPeriod;
  startsOn: string;
  endsOn: string | null;
  rollover?: boolean;
}

export const createBudget = async (values: BudgetValues): Promise<string> => {
  const id = newId();

  await db.insert(budgets).values({
    id,
    name: values.name,
    categoryId: values.categoryId,
    accountId: values.accountId,
    amount: toMicros(Math.abs(values.amount)),
    currency: values.currency,
    period: values.period,
    startsOn: values.startsOn,
    endsOn: values.endsOn,
    ...rolloverOf(values),
  });

  return id;
};

export const updateBudget = (
  id: string,
  values: BudgetValues,
): Promise<unknown> =>
  db
    .update(budgets)
    .set({
      name: values.name,
      categoryId: values.categoryId,
      accountId: values.accountId,
      amount: toMicros(Math.abs(values.amount)),
      currency: values.currency,
      period: values.period,
      startsOn: values.startsOn,
      endsOn: values.endsOn,
      ...rolloverOf(values),
    })
    .where(eq(budgets.id, id));

export const deleteBudget = (id: string): Promise<unknown> =>
  db.delete(budgets).where(eq(budgets.id, id));
