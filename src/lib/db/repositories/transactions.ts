import { asc, between, desc, eq, inArray, sql } from 'drizzle-orm';

import {
  accounts,
  categories,
  db,
  payees,
  transactions,
  type NewTransaction,
} from '@/lib/db';
import { nowIso } from '@/lib/time';
import { transactionTags, tags } from '@/lib/db';
import type { TransactionFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import type { TransactionValues } from '@/features/transactions/domain/draft';
import { microsFromRaw, type Micros } from '@/lib/money';
import { newId } from '@/lib/id';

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
  payeeName: payees.name,
  accountId: transactions.accountId,
  counterAccountId: transactions.counterAccountId,
  categoryId: transactions.categoryId,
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

export const transactionCountQuery = (filter: TransactionFilter) =>
  db
    .select({ total: sql<number>`count(*)` })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(filterWhere(filter));

export const tagNamesForQuery = (ids: readonly string[]) =>
  db
    .select({ transactionId: transactionTags.transactionId, name: tags.name })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId))
    .where(inArray(transactionTags.transactionId, [...ids]));

export const transactionListQuery = db
  .select({
    id: transactions.id,
    type: transactions.type,
    amount: transactions.amount,
    currency: transactions.currency,
    fxRate: transactions.fxRate,
    occurredAt: transactions.occurredAt,
    note: transactions.note,
    accountName: accounts.name,
    categoryName: categories.name,
    payeeName: payees.name,
    accountId: transactions.accountId,
    counterAccountId: transactions.counterAccountId,
    categoryId: transactions.categoryId,
    tagNames: sql<string>`coalesce((
      select group_concat(tg.name, ',') from transaction_tags tt
      join tags tg on tg.id = tt.tag_id
      where tt.transaction_id = ${transactions.id}
    ), '')`,
  })
  .from(transactions)
  .leftJoin(accounts, eq(transactions.accountId, accounts.id))
  .leftJoin(categories, eq(transactions.categoryId, categories.id))
  .leftJoin(payees, eq(transactions.payeeId, payees.id))
  .orderBy(desc(transactions.occurredAt));

/**
 * The columns a summary needs, without the per-row tag lookup. The calendar
 * and budgets read thousands of rows and never show a tag, and paying for that
 * subquery three times over is what made the app crawl.
 */
export const transactionSummaryQuery = db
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
    payeeName: payees.name,
  })
  .from(transactions)
  .leftJoin(accounts, eq(transactions.accountId, accounts.id))
  .leftJoin(categories, eq(transactions.categoryId, categories.id))
  .leftJoin(payees, eq(transactions.payeeId, payees.id))
  .orderBy(desc(transactions.occurredAt));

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
      payeeName: payees.name,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id))
    .where(between(transactions.occurredAt, from, to))
    .orderBy(desc(transactions.occurredAt));

export const findTransaction = async (id: string) => {
  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  return rows[0] ?? null;
};

const resolvePayee = async (name: string | null): Promise<string | null> => {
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
): Promise<string> => {
  const id = newId();

  const row: NewTransaction = {
    id,
    type: values.type,
    amount: values.amount,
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

export const createSplitTransaction = async (
  values: TransactionValues,
  payeeName: string | null,
  parts: readonly { categoryId: string | null; amount: Micros; note: string }[],
): Promise<string> => {
  const splitGroupId = newId();
  const payeeId = await resolvePayee(payeeName);
  const sign = Number(values.amount) < 0 ? -1 : 1;

  const rows: NewTransaction[] = parts.map((part) => ({
    id: newId(),
    type: values.type,
    amount: microsFromRaw(sign * Math.abs(Number(part.amount))),
    currency: values.currency,
    occurredAt: values.occurredAt,
    accountId: values.accountId,
    counterAccountId: values.counterAccountId,
    categoryId: part.categoryId,
    payeeId,
    note: part.note || values.note,
    source: 'manual',
    splitGroupId,
  }));

  await db.insert(transactions).values(rows);

  return splitGroupId;
};

export const updateTransaction = async (
  id: string,
  values: TransactionValues,
  payeeName: string | null,
): Promise<void> => {
  await db
    .update(transactions)
    .set({
      type: values.type,
      amount: values.amount,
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

export const defaultOccurredAt = (): string => nowIso();
