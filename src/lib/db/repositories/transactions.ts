import {
  and,
  asc,
  between,
  desc,
  eq,
  gte,
  inArray,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import {
  accounts,
  categories,
  connections,
  db,
  inOneCommit,
  recurrences,
  transactionItems,
  transactions,
  type NewTransaction,
  type Transaction,
} from '@/lib/db';
import type {
  TransactionSource,
  TransactionStatus,
} from '@/lib/db/schema/transactions';
import { nowIso } from '@/lib/time';
import { transactionTags, tags } from '@/lib/db';
import type { TransactionFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import { searchesByName } from '@/features/transactions/domain/filter';
import type { TransactionValues } from '@/features/transactions/domain/draft';
import { microsFromRaw, type Micros } from '@/lib/money';
import { newId } from '@/lib/id';
import { setTransactionItems } from '@/lib/db/repositories/items';
import {
  frozenFee,
  frozenMoney,
  type FrozenFee,
  type FrozenMoney,
} from '@/features/transactions/domain/account-amount';
import { rateBetween, type RateTable } from '@/features/rates/domain/api';
import { rateResolver } from '@/features/transactions/domain/rate-fields';
import { IN_STATISTICS, carriedTotal, carriedWhere } from '@/lib/db/ledger-sql';

const accountCurrencies = async (
  ids: readonly (string | null)[],
): Promise<ReadonlyMap<string, string>> => {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (wanted.length === 0) return new Map();

  const held = await db
    .select({ id: accounts.id, currency: accounts.currency })
    .from(accounts)
    .where(inArray(accounts.id, wanted));

  return new Map(held.map((row) => [row.id, row.currency]));
};

export const heldAmounts = async (
  values: TransactionValues,
  table: RateTable | null,
  baseCurrency: string,
): Promise<FrozenMoney & FrozenFee> =>
  amountsHeld(
    values,
    await accountCurrencies([values.accountId, values.counterAccountId]),
    table,
    baseCurrency,
  );

const amountsHeld = (
  values: TransactionValues,
  currencyOf: ReadonlyMap<string, string>,
  table: RateTable | null,
  baseCurrency: string,
): FrozenMoney & FrozenFee => {
  const own = currencyOf.get(values.accountId) ?? values.currency;
  const rateTo = rateResolver({
    accountRate: values.rate,
    baseRate: values.baseRate,
    accountCurrency: own,
    baseCurrency,
    live: (currency) => rateBetween(values.currency, currency, table),
  });

  const money = frozenMoney({
    received: values.received === null ? null : Number(values.received),
    amount: Number(values.amount),
    currency: values.currency,
    baseCurrency,
    accountCurrency: own,
    counterCurrency: values.counterAccountId
      ? (currencyOf.get(values.counterAccountId) ?? values.currency)
      : null,
    rateTo,
  });

  return {
    ...money,
    ...frozenFee({
      fee: values.fee == null ? null : Number(values.fee),
      feeCurrency: values.feeCurrency ?? null,
      baseCurrency,
      accountCurrency: own,
      rateTo: (from, to) =>
        from.toUpperCase() === values.currency.toUpperCase()
          ? rateTo(to)
          : rateBetween(from, to, table),
    }),
  };
};

const ON_ACCOUNT = eq(transactions.accountId, accounts.id);
const ON_CATEGORY = eq(transactions.categoryId, categories.id);
const ITEMS_LINE = sql<string | null>`(
  SELECT group_concat(name, ', ')
  FROM (
    SELECT i.name AS name
    FROM transaction_items ti
    JOIN items i ON i.id = ti.item_id
    WHERE ti.transaction_id = ${transactions.id}
    ORDER BY ti.sort_order
  )
)`;

const TAG_NAMES = sql<string | null>`(
  SELECT group_concat(name, char(31))
  FROM (
    SELECT tg.name || char(30) || coalesce(tg.color, '') AS name
    FROM transaction_tags tt
    JOIN tags tg ON tg.id = tt.tag_id
    WHERE tt.transaction_id = ${transactions.id}
    ORDER BY tg.name
  )
)`;

const SUMMARY_COLUMNS = {
  id: transactions.id,
  type: transactions.type,
  amount: transactions.amount,
  currency: transactions.currency,
  fxRate: transactions.fxRate,
  occurredAt: transactions.occurredAt,
  note: transactions.note,
  accountId: transactions.accountId,
  counterAccountId: transactions.counterAccountId,
  categoryId: transactions.categoryId,
  accountName: accounts.name,
  categoryName: categories.name,
  categoryIcon: categories.icon,
  categoryColor: categories.color,
  itemsLine: ITEMS_LINE,
  fee: transactions.fee,
  feeCurrency: transactions.feeCurrency,
  feeFxRate: transactions.feeFxRate,
};

const LIST_COLUMNS = {
  ...SUMMARY_COLUMNS,
  splitGroupId: transactions.splitGroupId,
  status: transactions.status,
  tagLine: TAG_NAMES,
};

export interface Page {
  filter: TransactionFilter;
  limit: number;
  offset?: number;
}

const orderFor = () => desc(transactions.occurredAt);

export const transactionPageQuery = ({ filter, limit, offset = 0 }: Page) =>
  db
    .select(LIST_COLUMNS)
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(filterWhere(filter))
    .orderBy(orderFor())
    .limit(limit)
    .offset(offset);

export const transactionCountQuery = (filter: TransactionFilter) => {
  const counted = db
    .select({ total: sql<number>`count(*)` })
    .from(transactions);

  if (!searchesByName(filter)) return counted.where(filterWhere(filter));

  return counted
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(filterWhere(filter));
};

export const tagNamesForQuery = (ids: readonly string[]) =>
  db
    .select({
      transactionId: transactionTags.transactionId,
      tagId: tags.id,
      name: tags.name,
      color: tags.color,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId))
    .where(inArray(transactionTags.transactionId, [...ids]));

export const COUNTED = eq(transactions.status, 'accepted');

export const SUGGESTION_DEPTH = 50;

export const LEDGER_DEPTH = 5000;

export const transactionSummaryQuery = (limit = SUGGESTION_DEPTH) =>
  db
    .select(SUMMARY_COLUMNS)
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(COUNTED)
    .orderBy(desc(transactions.occurredAt))
    .limit(limit);

export const draftRowsQuery = () =>
  db
    .select(SUMMARY_COLUMNS)
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(eq(transactions.status, 'draft'))
    .orderBy(desc(transactions.occurredAt))
    .limit(SUGGESTION_DEPTH);

export const itemHistoryQuery = () =>
  db
    .select({
      id: transactions.id,
      type: transactions.type,
      itemsLine: ITEMS_LINE,
      note: transactions.note,
      amount: transactions.amount,
      currency: transactions.currency,
      accountId: transactions.accountId,
      categoryId: transactions.categoryId,
      occurredAt: transactions.occurredAt,
    })
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .where(
      and(
        COUNTED,
        sql`EXISTS (SELECT 1 FROM transaction_items ti WHERE ti.transaction_id = ${transactions.id})`,
      ),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(LEDGER_DEPTH);

export const spendingRowsQuery = (limit = LEDGER_DEPTH) =>
  db
    .select({
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      fxRate: transactions.fxRate,
      occurredAt: transactions.occurredAt,
      accountId: transactions.accountId,
      categoryId: transactions.categoryId,
    })
    .from(transactions)
    .where(COUNTED)
    .orderBy(desc(transactions.occurredAt))
    .limit(limit);

export const transactionsBetweenQuery = (from: string, to: string) =>
  db
    .select(SUMMARY_COLUMNS)
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(and(between(transactions.occurredAt, from, to), IN_STATISTICS))
    .orderBy(desc(transactions.occurredAt));

const counterAccounts = alias(accounts, 'counter_accounts');

export const flowBetweenQuery = (from: string, to: string) =>
  db
    .select({
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      fxRate: transactions.fxRate,
      fee: transactions.fee,
      feeCurrency: transactions.feeCurrency,
      feeFxRate: transactions.feeFxRate,
      accountTypeId: accounts.typeId,
      accountSpendable: accounts.spendable,
      counterAccountTypeId: counterAccounts.typeId,
      counterAccountSpendable: counterAccounts.spendable,
    })
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(
      counterAccounts,
      eq(transactions.counterAccountId, counterAccounts.id),
    )
    .where(and(between(transactions.occurredAt, from, to), IN_STATISTICS));

const parentCategories = alias(categories, 'parent_categories');

export const transactionQuery = (id: string) =>
  db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      fxRate: transactions.fxRate,
      accountAmount: transactions.accountAmount,
      counterAmount: transactions.counterAmount,
      fee: transactions.fee,
      feeCurrency: transactions.feeCurrency,
      feeAccountAmount: transactions.feeAccountAmount,
      occurredAt: transactions.occurredAt,
      note: transactions.note,
      counted: transactions.counted,
      accountId: transactions.accountId,
      counterAccountId: transactions.counterAccountId,
      categoryId: transactions.categoryId,
      itemsLine: ITEMS_LINE,
      status: transactions.status,
      source: transactions.source,
      externalId: transactions.externalId,
      transferGroupId: transactions.transferGroupId,
      splitGroupId: transactions.splitGroupId,
      createdAt: transactions.createdAt,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      parentCategoryName: parentCategories.name,
      connectionLabel: connections.label,
      recurrenceFrequency: recurrences.frequency,
    })
    .from(transactions)
    .leftJoin(categories, ON_CATEGORY)
    .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
    .leftJoin(connections, eq(transactions.connectionId, connections.id))
    .leftJoin(recurrences, eq(transactions.recurrenceId, recurrences.id))
    .where(eq(transactions.id, id))
    .limit(1);

type TransactionWrite = {
  values: TransactionValues;
  itemsLine: string | null;
  table: RateTable | null;
  baseCurrency: string;
  status?: TransactionStatus;
};

type SplitWrite = TransactionWrite & { parts: readonly SplitRow[] };

export const createTransaction = async ({
  values,
  itemsLine,
  table,
  baseCurrency,
  status = 'accepted',
  source = 'manual',
}: TransactionWrite & { source?: TransactionSource }): Promise<string> =>
  inOneCommit(async () => {
    const id = newId();

    const row: NewTransaction = {
      id,
      type: values.type,
      amount: values.amount,
      ...(await heldAmounts(values, table, baseCurrency)),
      currency: values.currency,
      occurredAt: values.occurredAt,
      accountId: values.accountId,
      counterAccountId: values.counterAccountId,
      categoryId: values.categoryId,
      note: values.note,
      counted: values.counted,
      status,
      source,
      transferGroupId: values.type === 'transfer' ? newId() : null,
    };

    await db.insert(transactions).values(row);
    await setTransactionItems(id, itemsLine, values.itemPrices);

    return id;
  });

const copyLinks = async (from: string, to: string): Promise<void> => {
  const tagged = await db
    .select({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, from));

  if (tagged.length > 0) {
    await db
      .insert(transactionTags)
      .values(tagged.map((tag) => ({ transactionId: to, tagId: tag.tagId })));
  }

  const linked = await db
    .select({
      itemId: transactionItems.itemId,
      amount: transactionItems.amount,
      position: transactionItems.position,
    })
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, from));

  if (linked.length > 0) {
    await db
      .insert(transactionItems)
      .values(
        linked.map((link) => ({ ...link, id: newId(), transactionId: to })),
      );
  }
};

const markedNote = (note: string | null, mark: string | null): string | null =>
  mark === null ? note : `${note ?? ''} ${mark}`.trim();

const rowsToCopy = async (id: string): Promise<Transaction[]> => {
  const [row] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  if (!row) throw new Error('transaction');
  if (row.splitGroupId === null) return [row];

  return db
    .select()
    .from(transactions)
    .where(eq(transactions.splitGroupId, row.splitGroupId))
    .orderBy(asc(transactions.createdAt));
};

export const duplicateTransaction = async (
  id: string,
  mark: string | null = null,
): Promise<string> =>
  inOneCommit(async () => {
    const originals = await rowsToCopy(id);
    const splitGroupId = originals.length > 1 ? newId() : null;
    const createdAt = nowIso();
    let chosen = id;

    for (const row of originals) {
      const copy = newId();

      await db.insert(transactions).values({
        ...row,
        id: copy,
        createdAt,
        note: markedNote(row.note, mark),
        transferGroupId: row.transferGroupId === null ? null : newId(),
        splitGroupId,
        source: 'manual',
        externalId: null,
        connectionId: null,
        recurrenceId: null,
        pending: false,
      });
      await copyLinks(row.id, copy);

      if (row.id === id) chosen = copy;
    }

    return chosen;
  });

export interface SplitRow {
  categoryId: string | null;
  accountId: string | null;
  amount: Micros;
  note: string;
  income: boolean;
}

interface Provenance {
  source: TransactionSource;
  externalId: string | null;
  connectionId: string | null;
  tagIds: readonly string[];
}

const MANUAL: Provenance = {
  source: 'manual',
  externalId: null,
  connectionId: null,
  tagIds: [],
};

const provenanceOf = async (where: SQL): Promise<Provenance> => {
  const held = await db
    .select({
      id: transactions.id,
      source: transactions.source,
      externalId: transactions.externalId,
      connectionId: transactions.connectionId,
    })
    .from(transactions)
    .where(where)
    .orderBy(asc(transactions.createdAt));

  const synced = held.find((row) => row.externalId !== null) ?? held[0];
  if (!synced) return MANUAL;

  const tagged = await db
    .selectDistinct({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(
      inArray(
        transactionTags.transactionId,
        held.map((row) => row.id),
      ),
    );

  return {
    source: synced.source,
    externalId: synced.externalId,
    connectionId: synced.connectionId,
    tagIds: tagged.map((row) => row.tagId),
  };
};

const tagAll = async (
  ids: readonly (string | undefined)[],
  tagIds: readonly string[],
): Promise<void> => {
  const links = ids
    .filter((id): id is string => id !== undefined)
    .flatMap((transactionId) =>
      tagIds.map((tagId) => ({ transactionId, tagId })),
    );

  if (links.length > 0) await db.insert(transactionTags).values(links);
};

const splitRow = (
  values: TransactionValues,
  part: SplitRow,
  first: boolean,
  held: {
    currencyOf: Awaited<ReturnType<typeof accountCurrencies>>;
    table: RateTable | null;
    baseCurrency: string;
    status: TransactionStatus;
    splitGroupId: string;
    kept: Provenance;
  },
): NewTransaction => {
  const amount = microsFromRaw(
    (part.income ? 1 : -1) * Math.abs(Number(part.amount)),
  );
  const accountId = part.accountId ?? values.accountId;
  return {
    id: newId(),
    type: part.income ? 'income' : 'expense',
    amount,
    ...amountsHeld(
      {
        ...values,
        amount,
        accountId,
        fee: first ? (values.fee ?? null) : null,
        feeCurrency: first ? (values.feeCurrency ?? null) : null,
      },
      held.currencyOf,
      held.table,
      held.baseCurrency,
    ),
    currency: values.currency,
    occurredAt: values.occurredAt,
    accountId,
    counterAccountId: values.counterAccountId,
    categoryId: part.categoryId,
    note: part.note || values.note,
    counted: values.counted,
    status: held.status,
    splitGroupId: held.splitGroupId,
    ...(first
      ? {
          source: held.kept.source,
          externalId: held.kept.externalId,
          connectionId: held.kept.connectionId,
        }
      : { source: 'manual' as const }),
  };
};

const writeSplit = async (
  {
    values,
    itemsLine,
    parts,
    table,
    baseCurrency,
    status = 'accepted',
  }: SplitWrite,
  group?: string,
  kept: Provenance = MANUAL,
): Promise<string> => {
  const splitGroupId = group ?? newId();
  const currencyOf = await accountCurrencies([
    values.counterAccountId,
    values.accountId,
    ...parts.map((part) => part.accountId),
  ]);

  const held = { currencyOf, table, baseCurrency, status, splitGroupId, kept };
  const rows: NewTransaction[] = parts.map((part, index) =>
    splitRow(values, part, index === 0, held),
  );

  await db.insert(transactions).values(rows);

  const first = rows[0]?.id;

  if (first) {
    await setTransactionItems(first, itemsLine, values.itemPrices);
  }

  await tagAll(
    rows.map((row) => row.id),
    kept.tagIds,
  );

  return splitGroupId;
};

export const createSplitTransaction = (write: SplitWrite): Promise<string> =>
  inOneCommit(() => writeSplit(write));

export const splitGroupQuery = (groupId: string) =>
  db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      accountAmount: transactions.accountAmount,
      currency: transactions.currency,
      categoryId: transactions.categoryId,
      accountId: transactions.accountId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      accountName: accounts.name,
      accountCurrency: accounts.currency,
      note: transactions.note,
      fee: transactions.fee,
      feeCurrency: transactions.feeCurrency,
    })
    .from(transactions)
    .leftJoin(categories, ON_CATEGORY)
    .leftJoin(accounts, ON_ACCOUNT)
    .where(eq(transactions.splitGroupId, groupId))
    .orderBy(asc(transactions.createdAt));

export const replaceSplitTransaction = async (
  groupId: string,
  write: SplitWrite,
): Promise<string> =>
  inOneCommit(async () => {
    const inGroup = eq(transactions.splitGroupId, groupId);
    const kept = await provenanceOf(inGroup);

    await db.delete(transactions).where(inGroup);

    return writeSplit(write, groupId, kept);
  });

export const splitIntoGroup = async (
  id: string,
  write: SplitWrite,
): Promise<string> =>
  inOneCommit(async () => {
    const original = eq(transactions.id, id);
    const kept = await provenanceOf(original);

    await db.delete(transactions).where(original);

    return writeSplit(write, undefined, kept);
  });

export const updateTransaction = async (
  id: string,
  {
    values,
    itemsLine,
    table,
    baseCurrency,
    status = 'accepted',
  }: TransactionWrite,
): Promise<void> =>
  inOneCommit(async () => {
    await db
      .update(transactions)
      .set({
        type: values.type,
        amount: values.amount,
        ...(await heldAmounts(values, table, baseCurrency)),
        currency: values.currency,
        occurredAt: values.occurredAt,
        accountId: values.accountId,
        counterAccountId: values.counterAccountId,
        categoryId: values.categoryId,
        note: values.note,
        counted: values.counted,
        status,
      })
      .where(eq(transactions.id, id));

    await setTransactionItems(id, itemsLine, values.itemPrices);
  });

export const deleteTransaction = async (id: string): Promise<void> => {
  await db.delete(transactions).where(eq(transactions.id, id));
};

export const setTransactionStatus = async (
  id: string,
  status: TransactionStatus,
): Promise<void> => {
  const [row] = await db
    .select({ splitGroupId: transactions.splitGroupId })
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  const group = row?.splitGroupId ?? null;

  await db
    .update(transactions)
    .set({ status })
    .where(
      group === null
        ? eq(transactions.id, id)
        : eq(transactions.splitGroupId, group),
    );
};

export const setTransactionNote = (
  id: string,
  note: string,
): Promise<unknown> =>
  db.update(transactions).set({ note }).where(eq(transactions.id, id));

export const recategorise = async (
  ids: readonly string[],
  categoryId: string,
): Promise<void> => {
  if (ids.length === 0) return;

  await db
    .update(transactions)
    .set({ categoryId })
    .where(inArray(transactions.id, [...ids]));
};

export const defaultOccurredAt = (): string => nowIso();

export const syncedSinceQuery = (since: string) =>
  db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      currency: transactions.currency,
      occurredAt: transactions.occurredAt,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.source, 'provider'),
        gte(transactions.occurredAt, since),
      ),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(200);

export const draftsSinceQuery = (since: string) =>
  db
    .select({
      id: transactions.id,
      amount: transactions.amount,
      currency: transactions.currency,
      occurredAt: transactions.occurredAt,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.status, 'draft'),
        gte(transactions.occurredAt, since),
      ),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(200);

export const draftCountQuery = () =>
  db
    .select({ total: sql<number>`count(*)` })
    .from(transactions)
    .where(eq(transactions.status, 'draft'));

export const currencyUseQuery = () =>
  db
    .select({ currency: transactions.currency })
    .from(transactions)
    .groupBy(transactions.currency)
    .orderBy(desc(sql`count(*)`))
    .limit(5);

export const draftIdsQuery = () =>
  db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.status, 'draft'));

export const carriedBeforeQuery = (
  before: string,
  baseCurrency: string,
  accountId: string | null,
) =>
  db
    .select({ total: carriedTotal(baseCurrency, accountId) })
    .from(transactions)
    .where(carriedWhere(before, accountId));
