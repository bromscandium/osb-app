import {
  and,
  asc,
  between,
  desc,
  eq,
  gte,
  inArray,
  lt,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import {
  accounts,
  categories,
  connections,
  db,
  payees,
  recurrences,
  transactions,
  type NewTransaction,
} from '@/lib/db';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import { nowIso } from '@/lib/time';
import { transactionTags, tags } from '@/lib/db';
import type { TransactionFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import { searchesByName } from '@/features/transactions/domain/filter';
import type { TransactionValues } from '@/features/transactions/domain/draft';
import { microsFromRaw, type Micros } from '@/lib/money';
import { newId } from '@/lib/id';
import {
  frozenMoney,
  type FrozenMoney,
} from '@/features/transactions/domain/account-amount';
import { rateBetween, type RateTable } from '@/features/rates/domain/api';
import { rateResolver } from '@/features/transactions/domain/rate-fields';

export const heldAmounts = async (
  values: TransactionValues,
  table: RateTable | null,
  baseCurrency: string,
): Promise<FrozenMoney> => {
  const ids = [values.accountId, values.counterAccountId].filter(
    (id): id is string => Boolean(id),
  );

  const held = await db
    .select({ id: accounts.id, currency: accounts.currency })
    .from(accounts)
    .where(inArray(accounts.id, ids));

  const currencyOf = new Map(held.map((row) => [row.id, row.currency]));
  const own = currencyOf.get(values.accountId) ?? values.currency;

  return frozenMoney({
    received: values.received === null ? null : Number(values.received),
    amount: Number(values.amount),
    currency: values.currency,
    baseCurrency,
    accountCurrency: own,
    counterCurrency: values.counterAccountId
      ? (currencyOf.get(values.counterAccountId) ?? values.currency)
      : null,
    rateTo: rateResolver({
      accountRate: values.rate,
      baseRate: values.baseRate,
      accountCurrency: own,
      baseCurrency,
      live: (currency) => rateBetween(values.currency, currency, table),
    }),
  });
};

const LIST_COLUMNS = {
  id: transactions.id,
  type: transactions.type,
  amount: transactions.amount,
  currency: transactions.currency,
  fxRate: transactions.fxRate,
  occurredAt: transactions.occurredAt,
  note: transactions.note,
  accountName: accounts.name,
  categoryName: categories.name,
  categoryIcon: categories.icon,
  categoryColor: categories.color,
  payeeName: payees.name,
  accountId: transactions.accountId,
  counterAccountId: transactions.counterAccountId,
  categoryId: transactions.categoryId,
  splitGroupId: transactions.splitGroupId,
  status: transactions.status,
};

export interface Page {
  filter: TransactionFilter;
  limit: number;
  offset?: number;
}

const orderFor = (filter: TransactionFilter) => {
  const column =
    filter.sortField === 'amount'
      ? transactions.amount
      : transactions.occurredAt;

  return filter.sortDirection === 'asc' ? asc(column) : desc(column);
};

export const transactionPageQuery = ({ filter, limit, offset = 0 }: Page) =>
  db
    .select(LIST_COLUMNS)
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(filterWhere(filter))
    .orderBy(orderFor(filter))
    .limit(limit)
    .offset(offset);

export const transactionCountQuery = (filter: TransactionFilter) => {
  const counted = db
    .select({ total: sql<number>`count(*)` })
    .from(transactions);

  if (!searchesByName(filter)) return counted.where(filterWhere(filter));

  return counted
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(filterWhere(filter));
};

export const tagNamesForQuery = (ids: readonly string[]) =>
  db
    .select({ transactionId: transactionTags.transactionId, name: tags.name })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId))
    .where(inArray(transactionTags.transactionId, [...ids]));

export const COUNTED = eq(transactions.status, 'accepted');

export const SUGGESTION_DEPTH = 300;

export const transactionSummaryQuery = (limit = SUGGESTION_DEPTH) =>
  db
    .select({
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
      payeeName: payees.name,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(COUNTED)
    .orderBy(desc(transactions.occurredAt))
    .limit(limit);

export const transactionsBetweenQuery = (from: string, to: string) =>
  db
    .select({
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
      payeeName: payees.name,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(and(between(transactions.occurredAt, from, to), COUNTED))
    .orderBy(desc(transactions.occurredAt));

const counterAccounts = alias(accounts, 'counter_accounts');

export const flowBetweenQuery = (from: string, to: string) =>
  db
    .select({
      type: transactions.type,
      amount: transactions.accountAmount,
      fxRate: transactions.fxRate,
      accountTypeId: accounts.typeId,
      accountSpendable: accounts.spendable,
      counterAccountTypeId: counterAccounts.typeId,
      counterAccountSpendable: counterAccounts.spendable,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(
      counterAccounts,
      eq(transactions.counterAccountId, counterAccounts.id),
    )
    .where(and(between(transactions.occurredAt, from, to), COUNTED));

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
      occurredAt: transactions.occurredAt,
      note: transactions.note,
      accountId: transactions.accountId,
      counterAccountId: transactions.counterAccountId,
      categoryId: transactions.categoryId,
      payeeName: payees.name,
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
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
    .leftJoin(connections, eq(transactions.connectionId, connections.id))
    .leftJoin(recurrences, eq(transactions.recurrenceId, recurrences.id))
    .where(eq(transactions.id, id))
    .limit(1);

export const resolvePayee = async (
  name: string | null,
): Promise<string | null> => {
  const trimmed = name?.trim();
  if (!trimmed) return null;

  const existing = await db
    .select()
    .from(payees)
    .where(sql`lower(${payees.name}) = lower(${trimmed})`)
    .limit(1);

  if (existing[0]) return existing[0].id;

  const id = newId();
  await db.insert(payees).values({ id, name: trimmed });
  return id;
};

export const createTransaction = async (
  values: TransactionValues,
  payeeName: string | null,
  table: RateTable | null,
  baseCurrency: string,
): Promise<string> => {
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
    payeeId: await resolvePayee(payeeName),
    note: values.note,
    source: 'manual',
    transferGroupId: values.type === 'transfer' ? newId() : null,
  };

  await db.insert(transactions).values(row);
  return id;
};

export const duplicateTransaction = async (
  id: string,
  mark: string | null = null,
): Promise<string> => {
  const [row] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  if (!row) throw new Error('transaction');

  const copy = newId();

  await db.insert(transactions).values({
    ...row,
    id: copy,
    createdAt: nowIso(),
    note: mark === null ? row.note : `${row.note ?? ''} ${mark}`.trim(),
    transferGroupId: row.transferGroupId === null ? null : newId(),
  });

  const tags = await db
    .select({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, id));

  if (tags.length > 0) {
    await db
      .insert(transactionTags)
      .values(tags.map((tag) => ({ transactionId: copy, tagId: tag.tagId })));
  }

  return copy;
};

export interface SplitRow {
  categoryId: string | null;
  accountId: string | null;
  amount: Micros;
  note: string;
  income: boolean;
}

export const createSplitTransaction = async (
  values: TransactionValues,
  payeeName: string | null,
  parts: readonly SplitRow[],
  table: RateTable | null,
  baseCurrency: string,
  group?: string,
): Promise<string> => {
  const splitGroupId = group ?? newId();
  const payeeId = await resolvePayee(payeeName);

  const rows: NewTransaction[] = [];
  for (const part of parts) {
    const amount = microsFromRaw(
      (part.income ? 1 : -1) * Math.abs(Number(part.amount)),
    );
    const accountId = part.accountId ?? values.accountId;
    rows.push({
      id: newId(),
      type: part.income ? 'income' : 'expense',
      amount,
      ...(await heldAmounts(
        { ...values, amount, accountId },
        table,
        baseCurrency,
      )),
      currency: values.currency,
      occurredAt: values.occurredAt,
      accountId,
      counterAccountId: values.counterAccountId,
      categoryId: part.categoryId,
      payeeId,
      note: part.note || values.note,
      source: 'manual',
      splitGroupId,
    });
  }

  await db.insert(transactions).values(rows);

  return splitGroupId;
};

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
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .where(eq(transactions.splitGroupId, groupId))
    .orderBy(asc(transactions.createdAt));

export const replaceSplitTransaction = async (
  groupId: string,
  values: TransactionValues,
  payeeName: string | null,
  parts: readonly SplitRow[],
  table: RateTable | null,
  baseCurrency: string,
): Promise<string> => {
  await db.delete(transactions).where(eq(transactions.splitGroupId, groupId));

  return createSplitTransaction(
    values,
    payeeName,
    parts,
    table,
    baseCurrency,
    groupId,
  );
};

export const splitIntoGroup = async (
  id: string,
  values: TransactionValues,
  payeeName: string | null,
  parts: readonly SplitRow[],
  table: RateTable | null,
  baseCurrency: string,
): Promise<string> => {
  await db.delete(transactions).where(eq(transactions.id, id));

  return createSplitTransaction(values, payeeName, parts, table, baseCurrency);
};

export const updateTransaction = async (
  id: string,
  values: TransactionValues,
  payeeName: string | null,
  table: RateTable | null,
  baseCurrency: string,
): Promise<void> => {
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
      payeeId: await resolvePayee(payeeName),
      note: values.note,
    })
    .where(eq(transactions.id, id));
};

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

export const draftCountQuery = () =>
  db
    .select({ total: sql<number>`count(*)` })
    .from(transactions)
    .where(eq(transactions.status, 'draft'));

export const carriedBeforeQuery = (
  before: string,
  baseCurrency: string,
  accountId: string | null,
) =>
  db
    .select({
      total: sql<number>`coalesce(sum(
      round(${transactions.amount} * (case
        when upper(${transactions.currency}) = upper(${baseCurrency}) then 1
        when ${transactions.fxRate} is null or ${transactions.fxRate} = 0 then 1
        else ${transactions.fxRate}
      end))
    ), 0)`,
    })
    .from(transactions)
    .where(
      and(
        lt(transactions.occurredAt, before),
        ne(transactions.type, 'transfer'),
        COUNTED,
        accountId === null
          ? undefined
          : or(
              eq(transactions.accountId, accountId),
              eq(transactions.counterAccountId, accountId),
            ),
      ),
    );
