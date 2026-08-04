import { asc, eq } from 'drizzle-orm';

import { budgets, categories, db, type BudgetPeriod } from '@/lib/db';
import { newId } from '@/lib/id';
import { toMicros } from '@/lib/money';
import { todayIso } from '@/lib/time';

export const budgetListQuery = db
  .select({
    id: budgets.id,
    categoryId: budgets.categoryId,
    categoryName: categories.name,
    categoryIcon: categories.icon,
    categoryColor: categories.color,
    amount: budgets.amount,
    currency: budgets.currency,
    period: budgets.period,
    startsOn: budgets.startsOn,
    rollover: budgets.rollover,
  })
  .from(budgets)
  .leftJoin(categories, eq(budgets.categoryId, categories.id))
  .orderBy(asc(categories.name));

export interface BudgetValues {
  categoryId: string;
  amount: number;
  currency: string;
  period: BudgetPeriod;
}

export const createBudget = async (values: BudgetValues): Promise<string> => {
  const id = newId();

  await db.insert(budgets).values({
    id,
    categoryId: values.categoryId,
    amount: toMicros(Math.abs(values.amount)),
    currency: values.currency,
    period: values.period,
    startsOn: todayIso(),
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
      categoryId: values.categoryId,
      amount: toMicros(Math.abs(values.amount)),
      currency: values.currency,
      period: values.period,
    })
    .where(eq(budgets.id, id));

export const deleteBudget = (id: string): Promise<unknown> =>
  db.delete(budgets).where(eq(budgets.id, id));
