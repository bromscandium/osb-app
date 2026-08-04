import { asc, desc, eq, sql } from 'drizzle-orm';

import {
  accounts,
  categories,
  db,
  tags,
  transactionTags,
  transactions,
} from '@/lib/db';
import { newId } from '@/lib/id';

export const tagListQuery = db
  .select({
    id: tags.id,
    name: tags.name,
    color: tags.color,
    icon: tags.icon,
    archived: tags.archived,
    usage: sql<number>`coalesce((
      select count(*) from transaction_tags tt where tt.tag_id = ${tags.id}
    ), 0)`,
  })
  .from(tags)
  .orderBy(asc(tags.name));

export interface TagValues {
  name: string;
  color: string | null;
  icon: string | null;
}

export const createTag = async (values: TagValues): Promise<string> => {
  const id = newId();

  await db.insert(tags).values({
    id,
    name: values.name.trim(),
    color: values.color,
    icon: values.icon,
  });

  return id;
};

export const updateTag = (id: string, values: TagValues): Promise<unknown> =>
  db
    .update(tags)
    .set({
      name: values.name.trim(),
      color: values.color,
      icon: values.icon,
    })
    .where(eq(tags.id, id));

export const deleteTag = (id: string): Promise<unknown> =>
  db.delete(tags).where(eq(tags.id, id));

export const transactionsForTagQuery = (tagId: string) =>
  db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      currency: transactions.currency,
      occurredAt: transactions.occurredAt,
      note: transactions.note,
      accountName: accounts.name,
      categoryName: categories.name,
    })
    .from(transactionTags)
    .innerJoin(transactions, eq(transactions.id, transactionTags.transactionId))
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(transactionTags.tagId, tagId))
    .orderBy(desc(transactions.occurredAt));

export const tagIdsForTransaction = async (
  transactionId: string,
): Promise<string[]> => {
  const rows = await db
    .select({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, transactionId));

  return rows.map((row) => row.tagId);
};

export const setTransactionTags = async (
  transactionId: string,
  tagIds: readonly string[],
): Promise<void> => {
  await db
    .delete(transactionTags)
    .where(eq(transactionTags.transactionId, transactionId));

  if (tagIds.length === 0) return;

  await db
    .insert(transactionTags)
    .values(tagIds.map((tagId) => ({ transactionId, tagId })))
    .onConflictDoNothing();
};

export const resolveTagNames = async (
  names: readonly string[],
): Promise<string[]> => {
  const ids: string[] = [];

  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;

    const existing = await db
      .select({ id: tags.id })
      .from(tags)
      .where(sql`lower(${tags.name}) = lower(${name})`)
      .limit(1);

    if (existing[0]) {
      ids.push(existing[0].id);
      continue;
    }

    const id = newId();
    await db.insert(tags).values({ id, name });
    ids.push(id);
  }

  return ids;
};

export const archiveTag = (id: string): Promise<unknown> =>
  db.update(tags).set({ archived: true }).where(eq(tags.id, id));

export const restoreTag = (id: string): Promise<unknown> =>
  db.update(tags).set({ archived: false }).where(eq(tags.id, id));
