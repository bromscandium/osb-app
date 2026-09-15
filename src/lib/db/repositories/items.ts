import { asc, count, eq, inArray, sql } from 'drizzle-orm';

import { categories, db, items, transactionItems } from '@/lib/db';
import { newId } from '@/lib/id';
import { allItemsIn } from '@/features/transactions/domain/items';

export const itemListQuery = () =>
  db
    .select({
      id: items.id,
      name: items.name,
      amount: items.amount,
      defaultCategoryId: items.defaultCategoryId,
      defaultCategoryName: categories.name,
      archived: items.archived,
      usage: count(transactionItems.id),
    })
    .from(items)
    .leftJoin(categories, eq(items.defaultCategoryId, categories.id))
    .leftJoin(transactionItems, eq(transactionItems.itemId, items.id))
    .groupBy(items.id)
    .orderBy(asc(items.name));

export const itemsForQuery = (ids: readonly string[]) =>
  db
    .select({
      transactionId: transactionItems.transactionId,
      name: items.name,
      amount: transactionItems.amount,
      position: transactionItems.position,
    })
    .from(transactionItems)
    .innerJoin(items, eq(items.id, transactionItems.itemId))
    .where(inArray(transactionItems.transactionId, [...ids]))
    .orderBy(asc(transactionItems.position));

export interface ItemValues {
  name: string;
  amount: number | null;
  defaultCategoryId: string | null;
}

export const itemNamed = async (name: string): Promise<string | null> => {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const [held] = await db
    .select({ id: items.id })
    .from(items)
    .where(sql`lower(${items.name}) = lower(${trimmed})`)
    .limit(1);

  return held?.id ?? null;
};

export const resolveItem = async (name: string): Promise<string | null> => {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const held = await itemNamed(trimmed);
  if (held) return held;

  const id = newId();
  await db.insert(items).values({ id, name: trimmed });

  return id;
};

export const setTransactionItems = async (
  transactionId: string,
  line: string | null,
): Promise<void> => {
  await db
    .delete(transactionItems)
    .where(eq(transactionItems.transactionId, transactionId));

  const names = allItemsIn(line ?? '');
  if (names.length === 0) return;

  const seen = new Set<string>();

  for (const [position, name] of names.entries()) {
    const itemId = await resolveItem(name);
    if (!itemId || seen.has(itemId)) continue;

    seen.add(itemId);

    await db
      .insert(transactionItems)
      .values({ id: newId(), transactionId, itemId, position });
  }
};

export const createItem = async (values: ItemValues): Promise<string> => {
  const id = newId();
  await db.insert(items).values({ id, ...values });

  return id;
};

export const updateItem = (id: string, values: ItemValues): Promise<unknown> =>
  db.update(items).set(values).where(eq(items.id, id));

export const deleteItem = (id: string): Promise<unknown> =>
  db.delete(items).where(eq(items.id, id));

export const archiveItem = (id: string): Promise<unknown> =>
  db.update(items).set({ archived: true }).where(eq(items.id, id));

export const restoreItem = (id: string): Promise<unknown> =>
  db.update(items).set({ archived: false }).where(eq(items.id, id));
