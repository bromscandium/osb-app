import { eq } from 'drizzle-orm';

import { db } from '@/lib/db/client';
import { items, transactionItems } from '@/lib/db/schema/items';

export const itemLinkQuery = () =>
  db
    .select({
      transactionId: transactionItems.transactionId,
      name: items.name,
      amount: transactionItems.amount,
    })
    .from(transactionItems)
    .innerJoin(items, eq(items.id, transactionItems.itemId));
