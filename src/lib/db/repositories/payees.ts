import { asc, eq, isNotNull, sql } from 'drizzle-orm';

import { categories, db, payees, transactions } from '@/lib/db';
import { newId } from '@/lib/id';

const usageByPayee = () =>
  db
    .select({
      payeeId: transactions.payeeId,
      usage: sql<number>`count(*)`.as('usage'),
      expenseUsage:
        sql<number>`sum(case when ${transactions.type} = 'expense' then 1 else 0 end)`.as(
          'expense_usage',
        ),
      incomeUsage:
        sql<number>`sum(case when ${transactions.type} = 'income' then 1 else 0 end)`.as(
          'income_usage',
        ),
      transferUsage:
        sql<number>`sum(case when ${transactions.type} = 'transfer' then 1 else 0 end)`.as(
          'transfer_usage',
        ),
    })
    .from(transactions)
    .where(isNotNull(transactions.payeeId))
    .groupBy(transactions.payeeId)
    .as('usage_by_payee');

export const payeeListQuery = () => {
  const counted = usageByPayee();

  return db
    .select({
      id: payees.id,
      name: payees.name,
      archived: payees.archived,
      defaultCategoryId: payees.defaultCategoryId,
      defaultCategoryName: categories.name,
      usage: sql<number>`coalesce(${counted.usage}, 0)`,
      expenseUsage: sql<number>`coalesce(${counted.expenseUsage}, 0)`,
      incomeUsage: sql<number>`coalesce(${counted.incomeUsage}, 0)`,
      transferUsage: sql<number>`coalesce(${counted.transferUsage}, 0)`,
    })
    .from(payees)
    .leftJoin(categories, eq(payees.defaultCategoryId, categories.id))
    .leftJoin(counted, eq(counted.payeeId, payees.id))
    .orderBy(asc(payees.name));
};

export interface PayeeValues {
  name: string;
  defaultCategoryId: string | null;
}

export const payeeNamed = async (
  name: string,
  besides: string | null = null,
): Promise<string | null> => {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const [row] = await db
    .select({ id: payees.id })
    .from(payees)
    .where(sql`lower(${payees.name}) = lower(${trimmed})`)
    .limit(1);

  if (!row || row.id === besides) return null;

  return row.id;
};

export const createPayee = async (values: PayeeValues): Promise<string> => {
  const held = await payeeNamed(values.name);
  if (held) return held;

  const id = newId();

  await db.insert(payees).values({
    id,
    name: values.name.trim(),
    defaultCategoryId: values.defaultCategoryId,
  });

  return id;
};

export const updatePayee = (
  id: string,
  values: PayeeValues,
): Promise<unknown> =>
  db
    .update(payees)
    .set({
      name: values.name.trim(),
      defaultCategoryId: values.defaultCategoryId,
    })
    .where(eq(payees.id, id));

export const archivePayee = (id: string): Promise<unknown> =>
  db.update(payees).set({ archived: true }).where(eq(payees.id, id));

export const restorePayee = (id: string): Promise<unknown> =>
  db.update(payees).set({ archived: false }).where(eq(payees.id, id));

export const deletePayee = (id: string): Promise<unknown> =>
  db.delete(payees).where(eq(payees.id, id));
