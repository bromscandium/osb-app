import { and, asc, desc, eq, gte, inArray, or, sql } from 'drizzle-orm';
import type { AnyColumn, SQL } from 'drizzle-orm';

import {
  categories,
  db,
  items,
  transactionItems,
  transactions,
} from '@/lib/db';
import { newId } from '@/lib/id';
import { allItemsIn } from '@/features/transactions/domain/items';
import type { ItemFilter } from '@/features/items/domain/filter';

const usageByItem = () =>
  db
    .select({
      itemId: transactionItems.itemId,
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
    .from(transactionItems)
    .innerJoin(
      transactions,
      eq(transactions.id, transactionItems.transactionId),
    )
    .groupBy(transactionItems.itemId)
    .as('usage_by_item');

export const itemListQuery = () => {
  const counted = usageByItem();

  return db
    .select({
      id: items.id,
      name: items.name,
      amount: items.amount,
      archived: items.archived,
      defaultCategoryId: items.defaultCategoryId,
      defaultCategoryName: categories.name,
      usage: sql<number>`coalesce(${counted.usage}, 0)`,
      expenseUsage: sql<number>`coalesce(${counted.expenseUsage}, 0)`,
      incomeUsage: sql<number>`coalesce(${counted.incomeUsage}, 0)`,
      transferUsage: sql<number>`coalesce(${counted.transferUsage}, 0)`,
    })
    .from(items)
    .leftJoin(categories, eq(items.defaultCategoryId, categories.id))
    .leftJoin(counted, eq(counted.itemId, items.id))
    .orderBy(asc(items.name));
};

const KIND_COLUMNS = {
  expense: 'expense_usage',
  income: 'income_usage',
  transfer: 'transfer_usage',
} as const;

export const itemPageQuery = (
  filter: ItemFilter,
  query: string,
  limit: number,
) => {
  const counted = usageByItem();

  const usage = sql<number>`coalesce(${counted.usage}, 0)`;
  const kindUsage = sql<number>`coalesce(${sql.raw(
    `${counted._.alias}.${KIND_COLUMNS[filter.kind]}`,
  )}, 0)`;

  const needle = query.trim();
  const escaped = needle.replace(/[\\%_]/gu, (one) => `\\${one}`);

  const shapes = [
    ...new Set([
      escaped.toLowerCase(),
      escaped.toUpperCase(),
      escaped.charAt(0).toUpperCase() + escaped.slice(1).toLowerCase(),
    ]),
  ].map((one) => `%${one}%`);

  const matches = (column: SQL | AnyColumn): SQL =>
    or(...shapes.map((shape) => sql`${column} like ${shape} escape '\\'`)) ??
    sql`1 = 1`;

  return db
    .select({
      id: items.id,
      name: items.name,
      amount: items.amount,
      archived: items.archived,
      defaultCategoryId: items.defaultCategoryId,
      defaultCategoryName: categories.name,
      usage,
      kindUsage,
    })
    .from(items)
    .leftJoin(categories, eq(items.defaultCategoryId, categories.id))
    .leftJoin(counted, eq(counted.itemId, items.id))
    .where(
      and(
        or(sql`${usage} = 0`, sql`${kindUsage} > 0`),
        gte(kindUsage, filter.atLeast),
        needle
          ? or(
              matches(items.name),
              matches(sql`coalesce(${categories.name}, '')`),
            )
          : undefined,
      ),
    )
    .orderBy(
      ...(filter.order === 'az'
        ? [asc(items.name)]
        : filter.order === 'za'
          ? [desc(items.name)]
          : filter.order === 'least'
            ? [asc(usage), asc(items.name)]
            : [desc(usage), asc(items.name)]),
    )
    .limit(limit);
};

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

export const itemNamed = async (
  name: string,
  besides: string | null = null,
): Promise<string | null> => {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const [row] = await db
    .select({ id: items.id })
    .from(items)
    .where(sql`lower(${items.name}) = lower(${trimmed})`)
    .limit(1);

  if (!row || row.id === besides) return null;

  return row.id;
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

const sqliteLower = (name: string): string =>
  name.replace(/[A-Z]/gu, (letter) => letter.toLowerCase());

const heldIds = async (
  names: readonly string[],
): Promise<Map<string, string>> => {
  const keys = [...new Set(names.map(sqliteLower))];

  const held = await db
    .select({ id: items.id, key: sql<string>`lower(${items.name})` })
    .from(items)
    .where(inArray(sql`lower(${items.name})`, keys));

  const idOf = new Map<string, string>();
  for (const row of held) if (!idOf.has(row.key)) idOf.set(row.key, row.id);

  return idOf;
};

const freshItems = (
  names: readonly string[],
  idOf: Map<string, string>,
): { id: string; name: string }[] => {
  const fresh: { id: string; name: string }[] = [];

  for (const name of names) {
    const key = sqliteLower(name);
    if (idOf.has(key)) continue;

    const id = newId();
    idOf.set(key, id);
    fresh.push({ id, name });
  }

  return fresh;
};

const itemLinks = (
  transactionId: string,
  names: readonly string[],
  idOf: ReadonlyMap<string, string>,
  prices: readonly (number | null)[],
): (typeof transactionItems.$inferInsert)[] => {
  const seen = new Set<string>();
  const links: (typeof transactionItems.$inferInsert)[] = [];

  for (const [position, name] of names.entries()) {
    const itemId = idOf.get(sqliteLower(name));
    if (!itemId || seen.has(itemId)) continue;

    seen.add(itemId);
    links.push({
      id: newId(),
      transactionId,
      itemId,
      amount: prices[position] ?? null,
      position,
    });
  }

  return links;
};

export const setTransactionItems = async (
  transactionId: string,
  line: string | null,
  prices: readonly (number | null)[] = [],
): Promise<void> => {
  await db
    .delete(transactionItems)
    .where(eq(transactionItems.transactionId, transactionId));

  const names = allItemsIn(line ?? '');
  if (names.length === 0) return;

  const idOf = await heldIds(names);
  const fresh = freshItems(names, idOf);

  if (fresh.length > 0) await db.insert(items).values(fresh);

  const links = itemLinks(transactionId, names, idOf, prices);

  if (links.length > 0) await db.insert(transactionItems).values(links);
};

export const createItem = async (values: ItemValues): Promise<string> => {
  const held = await itemNamed(values.name);
  if (held) return held;

  const id = newId();

  await db.insert(items).values({
    id,
    name: values.name.trim(),
    amount: values.amount,
    defaultCategoryId: values.defaultCategoryId,
  });

  return id;
};

export const updateItem = (id: string, values: ItemValues): Promise<unknown> =>
  db
    .update(items)
    .set({
      name: values.name.trim(),
      amount: values.amount,
      defaultCategoryId: values.defaultCategoryId,
    })
    .where(eq(items.id, id));

export const archiveItem = (id: string): Promise<unknown> =>
  db.update(items).set({ archived: true }).where(eq(items.id, id));

export const restoreItem = (id: string): Promise<unknown> =>
  db.update(items).set({ archived: false }).where(eq(items.id, id));

export const deleteItem = (id: string): Promise<unknown> =>
  db.delete(items).where(eq(items.id, id));
