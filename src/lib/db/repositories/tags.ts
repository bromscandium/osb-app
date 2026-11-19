import { asc, eq } from 'drizzle-orm';

import { db, tags, transactionTags } from '@/lib/db';
import { newId } from '@/lib/id';

export const tagListQuery = () =>
  db
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      icon: tags.icon,
      archived: tags.archived,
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

export const tagQuery = (id: string) =>
  db.select().from(tags).where(eq(tags.id, id)).limit(1);

export const deleteTag = (id: string): Promise<unknown> =>
  db.delete(tags).where(eq(tags.id, id));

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

export const renameTag = (id: string, name: string): Promise<unknown> =>
  db.update(tags).set({ name: name.trim() }).where(eq(tags.id, id));

export const tagTransactions = async (
  transactionIds: readonly string[],
  tagId: string,
): Promise<void> => {
  if (transactionIds.length === 0) return;

  await db
    .insert(transactionTags)
    .values(transactionIds.map((transactionId) => ({ transactionId, tagId })))
    .onConflictDoNothing();
};

export const archiveTag = (id: string): Promise<unknown> =>
  db.update(tags).set({ archived: true }).where(eq(tags.id, id));

export const restoreTag = (id: string): Promise<unknown> =>
  db.update(tags).set({ archived: false }).where(eq(tags.id, id));
