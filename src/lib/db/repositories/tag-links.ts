import { eq } from 'drizzle-orm';

import { db, tags, transactionTags } from '@/lib/db';

export const tagLinkQuery = () =>
  db
    .select({
      transactionId: transactionTags.transactionId,
      name: tags.name,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId));
