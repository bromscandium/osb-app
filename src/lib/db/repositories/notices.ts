import { desc, eq, inArray, isNull } from 'drizzle-orm';

import { db, notices, type NewNotice } from '@/lib/db';
import { nowIso } from '@/lib/time';

export const noticeListQuery = () =>
  db
    .select({
      id: notices.id,
      packageName: notices.packageName,
      title: notices.title,
      body: notices.body,
      postedAt: notices.postedAt,
      handledAt: notices.handledAt,
      transactionId: notices.transactionId,
    })
    .from(notices)
    .where(isNull(notices.handledAt))
    .orderBy(desc(notices.postedAt))
    .limit(100);

export const keepNotices = async (
  rows: readonly Omit<NewNotice, 'id'>[],
): Promise<number> => {
  if (rows.length === 0) return 0;

  const written = await db
    .insert(notices)
    .values([...rows])
    .onConflictDoNothing()
    .returning({ id: notices.id });

  return written.length;
};

export const markNoticeHandled = (
  id: string,
  transactionId: string | null = null,
): Promise<unknown> =>
  db
    .update(notices)
    .set({ handledAt: nowIso(), transactionId })
    .where(eq(notices.id, id));

export const forgetNotice = (id: string): Promise<unknown> =>
  db.delete(notices).where(eq(notices.id, id));

export const forgetStrangers = async (
  known: readonly string[],
): Promise<void> => {
  const rows = await db
    .select({ id: notices.id, packageName: notices.packageName })
    .from(notices)
    .where(isNull(notices.handledAt));

  const strangers = rows
    .filter((row) => !known.includes(row.packageName))
    .map((row) => row.id);

  if (strangers.length > 0)
    await db.delete(notices).where(inArray(notices.id, strangers));
};

export const forgetUnread = async (
  dropped: (row: {
    packageName: string;
    title: string;
    body: string;
    postedAt: string;
  }) => boolean,
): Promise<void> => {
  const rows = await db
    .select({
      id: notices.id,
      packageName: notices.packageName,
      title: notices.title,
      body: notices.body,
      postedAt: notices.postedAt,
    })
    .from(notices)
    .where(isNull(notices.handledAt));

  const gone = rows.filter(dropped).map((row) => row.id);

  if (gone.length > 0)
    await db.delete(notices).where(inArray(notices.id, gone));
};

export const forgetAllNotices = (): Promise<unknown> =>
  db.delete(notices).where(isNull(notices.handledAt));
