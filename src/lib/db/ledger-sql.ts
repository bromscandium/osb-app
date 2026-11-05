import { and, eq, isNotNull, lt, ne, or, sql, type SQL } from 'drizzle-orm';

import { transactions } from '@/lib/db/schema';

export interface LedgerPoint {
  occurredAt: string;
  createdAt: string;
  id: string;
}

const upTo = (point: LedgerPoint | null): SQL =>
  point === null
    ? sql``
    : sql`and t.occurred_at <= ${point.occurredAt} and (
        t.occurred_at < ${point.occurredAt}
        or t.created_at < ${point.createdAt}
        or (t.created_at = ${point.createdAt} and t.id <= ${point.id})
      )`;

export const accountMovement = (
  point: LedgerPoint | null,
) => sql<number>`coalesce((
  select sum(t.account_amount - coalesce(t.fee_account_amount, 0))
  from transactions t
  where t.account_id = accounts.id and t.status = 'accepted' ${upTo(point)}
), 0)`;

export const counterMovement = (
  point: LedgerPoint | null,
) => sql<number>`coalesce((
  select sum(t.counter_amount) from transactions t
  where t.counter_account_id = accounts.id and t.status = 'accepted' ${upTo(point)}
), 0)`;

export const ACCOUNT_MOVEMENT = accountMovement(null);

export const COUNTER_MOVEMENT = counterMovement(null);

export const IN_STATISTICS = and(
  eq(transactions.status, 'accepted'),
  eq(transactions.counted, true),
);

export const carriedTotal = (baseCurrency: string, accountId: string | null) =>
  sql<number>`coalesce(sum(
    (case when ${transactions.type} = 'transfer' then 0 else
    round(${transactions.amount} * (case
      when upper(${transactions.currency}) = upper(${baseCurrency}) then 1
      when ${transactions.fxRate} is null or ${transactions.fxRate} = 0 then 1
      else ${transactions.fxRate}
    end)) end)
    - (case when ${accountId} is null or ${transactions.accountId} = ${accountId}
      then round(coalesce(${transactions.fee}, 0) * (case
        when ${transactions.feeCurrency} is null then 1
        when upper(${transactions.feeCurrency}) = upper(${baseCurrency}) then 1
        when ${transactions.feeFxRate} is null or ${transactions.feeFxRate} = 0 then 1
        else ${transactions.feeFxRate}
      end)) else 0 end)
  ), 0)`;

export const carriedWhere = (
  before: string,
  accountId: string | null,
): SQL | undefined =>
  and(
    lt(transactions.occurredAt, before),
    // Stryker disable next-line StringLiteral: a transfer without a fee adds nothing to carriedTotal; the clause only prunes rows
    or(ne(transactions.type, 'transfer'), isNotNull(transactions.fee)),
    IN_STATISTICS,
    accountId === null
      ? undefined
      : or(
          eq(transactions.accountId, accountId),
          eq(transactions.counterAccountId, accountId),
        ),
  );
