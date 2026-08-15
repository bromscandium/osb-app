import { asc, eq, sql } from 'drizzle-orm';

import { categories, db, payees } from '@/lib/db';
import { newId } from '@/lib/id';

export const payeeListQuery = () =>
  db
    .select({
      id: payees.id,
      name: payees.name,
      archived: payees.archived,
      defaultCategoryId: payees.defaultCategoryId,
      defaultCategoryName: categories.name,
      usage: sql<number>`coalesce((
      select count(*) from transactions t where t.payee_id = ${payees.id}
    ), 0)`,
      expenseUsage: sql<number>`coalesce((
      select count(*) from transactions t
      where t.payee_id = ${payees.id} and t.type = 'expense'
    ), 0)`,
      incomeUsage: sql<number>`coalesce((
      select count(*) from transactions t
      where t.payee_id = ${payees.id} and t.type = 'income'
    ), 0)`,
      transferUsage: sql<number>`coalesce((
      select count(*) from transactions t
      where t.payee_id = ${payees.id} and t.type = 'transfer'
    ), 0)`,
    })
    .from(payees)
    .leftJoin(categories, eq(payees.defaultCategoryId, categories.id))
    .orderBy(asc(payees.name));

export interface PayeeValues {
  name: string;
  defaultCategoryId: string | null;
}

export const createPayee = async (values: PayeeValues): Promise<string> => {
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
