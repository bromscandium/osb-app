import { and, between, eq } from 'drizzle-orm';

import { db } from '@/lib/db/client';
import { items, transactionItems } from '@/lib/db/schema/items';
import { transactions } from '@/lib/db/schema/transactions';

export const itemLinkQuery = (from: string, to: string) =>
  db
    .select({
      transactionId: transactionItems.transactionId,
      name: items.name,
      amount: transactionItems.amount,
    })
    .from(transactionItems)
    .innerJoin(items, eq(items.id, transactionItems.itemId))
    .innerJoin(
      transactions,
      and(
        eq(transactions.id, transactionItems.transactionId),
        between(transactions.occurredAt, from, to),
      ),
    );
