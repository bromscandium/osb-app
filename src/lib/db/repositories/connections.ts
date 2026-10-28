import {
  and,
  between,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  sql,
} from 'drizzle-orm';

import {
  accounts,
  categories,
  connections,
  db,
  inOneCommit,
  transactionItems,
  transactions,
} from '@/lib/db';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import type { ExternalTx } from '@/lib/providers/types';
import type { AutoStatus } from '@/lib/db/schema/connections';
import type { RateTable } from '@/features/rates/domain/api';
import { heldAmounts } from './transactions';
import { resolveItem, setTransactionItems } from './items';
import { mccNames } from '@/lib/providers/mcc';
import type { CategoryKind } from '@/lib/db/schema/categories';
import { TWIN_WINDOW_MS } from '@/features/notifications/domain/twin';
import { safeName } from '@/features/transactions/domain/items';

export const connectionListQuery = () =>
  db
    .select({
      id: connections.id,
      providerId: connections.providerId,
      institutionId: connections.institutionId,
      label: connections.label,
      seenThrough: connections.seenThrough,
      lastCheckedAt: connections.lastCheckedAt,
      writeAs: connections.writeAs,
      enabled: connections.enabled,
      accountCount: sql<number>`(
      select count(*) from accounts a where a.connection_id = connections.id
    )`,
    })
    .from(connections);

export interface ConnectionValues {
  providerId: string;
  institutionId: string;
  label: string;
  writeAs?: AutoStatus;
}

export const createConnection = async (
  values: ConnectionValues,
): Promise<string> => {
  const id = newId();

  await db.insert(connections).values({
    id,
    providerId: values.providerId,
    institutionId: values.institutionId,
    label: values.label.trim(),
    ...(values.writeAs ? { writeAs: values.writeAs } : {}),
    seenThrough: nowIso(),
  });

  return id;
};

export const connectionForInstitution = async (
  institutionId: string,
): Promise<string | null> => {
  const [row] = await db
    .select({ id: connections.id })
    .from(connections)
    .where(eq(connections.institutionId, institutionId))
    .limit(1);

  return row?.id ?? null;
};

export const markConnectionSynced = (
  id: string,
  checkedAt: string,
  cursor: string | null,
): Promise<unknown> =>
  db
    .update(connections)
    .set({
      lastCheckedAt: checkedAt,
      ...(cursor === null ? {} : { seenThrough: cursor }),
    })
    .where(eq(connections.id, id));

export const deleteConnection = async (id: string): Promise<void> => {
  await db
    .update(accounts)
    .set({ connectionId: null, externalId: null })
    .where(eq(accounts.connectionId, id));

  await db.delete(connections).where(eq(connections.id, id));
};

export const linkedAccountsQuery = (connectionId: string) =>
  db
    .select({
      id: accounts.id,
      name: accounts.name,
      currency: accounts.currency,
      externalId: accounts.externalId,
    })
    .from(accounts)
    .where(
      and(
        eq(accounts.connectionId, connectionId),
        isNotNull(accounts.externalId),
      ),
    );

export const CONNECTION_GONE = 'connection-gone';

export const linkAccount = async (
  accountId: string,
  connectionId: string,
  externalId: string,
): Promise<void> => {
  const [held] = await db
    .select({ id: connections.id })
    .from(connections)
    .where(eq(connections.id, connectionId))
    .limit(1);

  if (!held) throw new Error(CONNECTION_GONE);

  await db
    .update(accounts)
    .set({ connectionId: null, externalId: null })
    .where(
      and(
        eq(accounts.connectionId, connectionId),
        eq(accounts.externalId, externalId),
      ),
    );

  await db
    .update(accounts)
    .set({ connectionId, externalId })
    .where(eq(accounts.id, accountId));
};

export const unlinkAccount = (accountId: string): Promise<unknown> =>
  db
    .update(accounts)
    .set({ connectionId: null, externalId: null })
    .where(eq(accounts.id, accountId));

export const accountForExternal = async (
  connectionId: string,
  externalId: string,
): Promise<string | null> => {
  const [row] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(
      and(
        eq(accounts.connectionId, connectionId),
        eq(accounts.externalId, externalId),
      ),
    )
    .limit(1);

  return row?.id ?? null;
};

export interface RecordOutcome {
  written: number;
  skipped: number;
  unlinked: number;
  adopted: number;
  settled: number;
}

export const expireHeld = (
  connectionId: string,
  before: string,
): Promise<unknown> =>
  db
    .update(transactions)
    .set({ pending: false })
    .where(
      and(
        eq(transactions.connectionId, connectionId),
        eq(transactions.pending, true),
        lt(transactions.occurredAt, before),
      ),
    );

const settleHeld = async (
  connectionId: string,
  entry: ExternalTx,
  table: RateTable | null,
  baseCurrency: string,
): Promise<boolean> => {
  const [held] = await db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      currency: transactions.currency,
      accountId: transactions.accountId,
      counterAccountId: transactions.counterAccountId,
      categoryId: transactions.categoryId,
      note: transactions.note,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.connectionId, connectionId),
        eq(transactions.externalId, entry.externalId),
        eq(transactions.pending, true),
      ),
    )
    .limit(1);

  if (!held) return false;

  const values = {
    type: entry.amount < 0 ? ('expense' as const) : ('income' as const),
    amount: entry.amount,
    currency: entry.currency,
    occurredAt: entry.occurredAt,
    accountId: held.accountId,
    counterAccountId: held.counterAccountId,
    categoryId: held.categoryId,
    note: held.note,
    counted: true,
    rate: chargedRate(entry),
    baseRate: null,
    received: null,
    fee: entry.fee ?? null,
    feeCurrency: null,
  };

  await db
    .update(transactions)
    .set({
      amount: entry.amount,
      currency: entry.currency,
      ...(await heldAmounts(values, table, baseCurrency)),
      pending: entry.pending === true,
    })
    .where(eq(transactions.id, held.id));

  return true;
};

const alreadyWritten = async (
  accountId: string,
  entry: ExternalTx,
): Promise<string | null> => {
  const when = Date.parse(entry.occurredAt);
  if (!Number.isFinite(when)) return null;

  const [row] = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        eq(transactions.accountId, accountId),
        inArray(transactions.type, ['expense', 'income']),
        isNull(transactions.externalId),
        eq(transactions.currency, entry.currency),
        eq(transactions.amount, entry.amount),
        between(
          transactions.occurredAt,
          new Date(when - TWIN_WINDOW_MS).toISOString(),
          new Date(when + TWIN_WINDOW_MS).toISOString(),
        ),
      ),
    )
    .limit(1);

  return row?.id ?? null;
};

const chargedRate = (entry: ExternalTx): number | null => {
  if (entry.accountAmount === undefined) return null;

  const charged = Math.abs(Number(entry.accountAmount));
  const spent = Math.abs(Number(entry.amount));

  if (charged === 0 || spent === 0) return null;

  return charged / spent;
};

const categoryFor = async (
  itemId: string | null,
  entry: ExternalTx,
  kind: CategoryKind,
): Promise<string | null> => {
  if (itemId) {
    const [last] = await db
      .select({ id: transactions.categoryId })
      .from(transactions)
      .innerJoin(
        transactionItems,
        eq(transactionItems.transactionId, transactions.id),
      )
      .where(
        and(
          eq(transactionItems.itemId, itemId),
          isNotNull(transactions.categoryId),
        ),
      )
      .orderBy(desc(transactions.occurredAt))
      .limit(1);

    if (last?.id) return last.id;
  }

  const names = mccNames(entry.mcc ?? null);
  if (names.length === 0) return null;

  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        inArray(sql`lower(${categories.name})`, [...names]),
        eq(categories.kind, kind),
      ),
    )
    .orderBy(
      sql`case when lower(${categories.name}) = ${names[0]} then 0 else 1 end`,
    )
    .limit(1);

  return row?.id ?? null;
};

type Tally = keyof RecordOutcome;

const nameOfEntry = (entry: ExternalTx): string | null => {
  const plain = entry.merchant ?? entry.description;
  return plain ? safeName(plain) || null : null;
};

const accountCached = async (
  resolved: Map<string, string | null>,
  connectionId: string,
  externalId: string,
): Promise<string | null> => {
  if (!resolved.has(externalId)) {
    resolved.set(
      externalId,
      await accountForExternal(connectionId, externalId),
    );
  }

  return resolved.get(externalId) ?? null;
};

const writeExternal = async (
  connectionId: string,
  accountId: string,
  entry: ExternalTx,
  table: RateTable | null,
  baseCurrency: string,
  writeAs: AutoStatus,
): Promise<Tally> => {
  const kind = entry.amount < 0 ? ('expense' as const) : ('income' as const);
  const named = nameOfEntry(entry);
  const itemId = named ? await resolveItem(named) : null;

  const values = {
    type: kind,
    amount: entry.amount,
    currency: entry.currency,
    occurredAt: entry.occurredAt,
    accountId,
    counterAccountId: null,
    categoryId: await categoryFor(itemId, entry, kind),
    note: entry.comment ?? null,
    counted: true,
    rate: chargedRate(entry),
    baseRate: null,
    received: null,
    fee: entry.fee ?? null,
    feeCurrency: null,
  };

  const written = await db
    .insert(transactions)
    .values({
      id: newId(),
      ...values,
      ...(await heldAmounts(values, table, baseCurrency)),
      pending: entry.pending === true,
      status: entry.pending ? 'draft' : writeAs,
      source: 'provider',
      externalId: entry.externalId,
      connectionId,
    })
    .onConflictDoNothing()
    .returning({ id: transactions.id });

  const kept = written[0]?.id;
  if (kept) await setTransactionItems(kept, named);

  return written.length > 0 ? 'written' : 'skipped';
};

const recordOne = async (
  connectionId: string,
  accountId: string,
  entry: ExternalTx,
  table: RateTable | null,
  baseCurrency: string,
  writeAs: AutoStatus,
): Promise<Tally> => {
  if (await settleHeld(connectionId, entry, table, baseCurrency)) {
    return 'settled';
  }

  const mine = await alreadyWritten(accountId, entry);

  if (mine) {
    await db
      .update(transactions)
      .set({ externalId: entry.externalId, connectionId })
      .where(eq(transactions.id, mine));

    return 'adopted';
  }

  return writeExternal(
    connectionId,
    accountId,
    entry,
    table,
    baseCurrency,
    writeAs,
  );
};

export const recordExternal = async (
  connectionId: string,
  incoming: readonly ExternalTx[],
  table: RateTable | null,
  baseCurrency: string,
  writeAs: AutoStatus = 'draft',
): Promise<RecordOutcome> =>
  inOneCommit(async () => {
    const outcome: RecordOutcome = {
      written: 0,
      skipped: 0,
      unlinked: 0,
      adopted: 0,
      settled: 0,
    };
    const resolved = new Map<string, string | null>();

    for (const entry of incoming) {
      const accountId = await accountCached(
        resolved,
        connectionId,
        entry.accountExternalId,
      );
      const tally = accountId
        ? await recordOne(
            connectionId,
            accountId,
            entry,
            table,
            baseCurrency,
            writeAs,
          )
        : 'unlinked';

      outcome[tally] += 1;
    }

    return outcome;
  });
