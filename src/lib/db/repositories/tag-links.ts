import { and, between, eq } from 'drizzle-orm';

import { db, tags, transactionTags, transactions } from '@/lib/db';

export const tagLinkQuery = (from?: string, to?: string) => {
  const base = db
    .select({
      transactionId: transactionTags.transactionId,
      name: tags.name,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId));

  if (from === undefined || to === undefined) return base;

  return base.innerJoin(
    transactions,
    and(
      eq(transactions.id, transactionTags.transactionId),
      between(transactions.occurredAt, from, to),
    ),
  );
};
