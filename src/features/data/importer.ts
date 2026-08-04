import { and, eq } from 'drizzle-orm';
import { File } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';

import {
  accountTypes,
  accounts,
  categories,
  currencies,
  db,
  payees,
  tags,
  transactionTags,
  transactions,
  type CategoryKind,
  type NewTransaction,
} from '@/lib/db';
import { normaliseToIso } from '@/lib/time';
import { DATABASE_DIRECTORY, sqliteDirectory, stageFile } from './staging';
import {
  emptySummary,
  isRealCategory,
  mapCategoryKind,
  isActive,
  mapAccountGroup,
  mapTransactionType,
  type ImportSummary,
} from './fydb-mapping';
import { newId } from '@/lib/id';

const IMPORT_FILE = 'osb-import.db';

type NamedTable = typeof payees | typeof tags;

const upsertNamed = async (
  table: NamedTable,
  rawName: string,
): Promise<string | null> => {
  const name = rawName.trim();
  if (!name) return null;

  const existing = await db
    .select({ id: table.id })
    .from(table)
    .where(eq(table.name, name))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const id = newId();
  await db.insert(table).values({ id, name });
  return id;
};

const upsertCategory = async (
  rawName: string,
  kind: CategoryKind,
  parentId: string | null,
): Promise<string | null> => {
  const name = rawName.trim();
  if (!name) return null;

  const existing = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.name, name), eq(categories.kind, kind)))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const id = newId();
  await db.insert(categories).values({ id, name, kind, parentId });

  return id;
};

const BATCH = 300;

/**
 * SQLite commits each statement on its own, so two thousand awaited inserts
 * are two thousand fsyncs — and every one of them wakes every live query.
 */
const chunked = <T>(rows: readonly T[]): T[][] => {
  const batches: T[][] = [];

  for (let at = 0; at < rows.length; at += BATCH) {
    batches.push(rows.slice(at, at + BATCH));
  }

  return batches;
};

interface Row {
  [column: string]: string | number | null;
}

const stageDatabase = async (source: File) => {
  await stageFile(source, IMPORT_FILE);

  return openDatabaseSync(IMPORT_FILE, {}, DATABASE_DIRECTORY);
};

const discardStagedDatabase = () => {
  const target = new File(sqliteDirectory(), IMPORT_FILE);
  if (target.exists) target.delete();
};

export const importBluecoins = async (picked: File): Promise<ImportSummary> => {
  const source = await stageDatabase(picked);
  const summary = emptySummary();

  try {
    const query = <T extends Row>(sql: string): T[] =>
      source.getAllSync<T>(sql);

    const codes = new Set<string>();
    for (const row of query<{ code: string | null }>(
      'SELECT DISTINCT transactionCurrency AS code FROM TRANSACTIONSTABLE UNION SELECT DISTINCT accountCurrency FROM ACCOUNTSTABLE',
    )) {
      if (row.code) codes.add(row.code);
    }

    if (codes.size > 0) {
      await db
        .insert(currencies)
        .values([...codes].map((code) => ({ code, name: code })))
        .onConflictDoNothing();
    }

    const typeIds = new Map<number, string>();
    for (const row of query<{
      accountTypeTableID: number;
      accountTypeName: string;
      accountingGroupID: number;
    }>('SELECT * FROM ACCOUNTTYPETABLE')) {
      const id = newId();
      typeIds.set(row.accountTypeTableID, id);
      await db.insert(accountTypes).values({
        id,
        name: row.accountTypeName,
        group: mapAccountGroup(row.accountingGroupID),
      });
    }

    const accountIds = new Map<number, string>();
    for (const row of query<{
      accountsTableID: number;
      accountName: string;
      accountTypeID: number;
      accountCurrency: string | null;
      accountHidden: number | null;
    }>('SELECT * FROM ACCOUNTSTABLE')) {
      const typeId = typeIds.get(row.accountTypeID);
      if (!typeId) continue;

      const id = newId();
      accountIds.set(row.accountsTableID, id);
      await db.insert(accounts).values({
        id,
        name: row.accountName,
        typeId,
        currency: row.accountCurrency ?? 'UAH',
        hidden: Boolean(row.accountHidden),
      });
      summary.accounts += 1;
    }

    const parentIds = new Map<number, string>();
    const parentKinds = new Map<number, CategoryKind>();

    for (const row of query<{
      parentCategoryTableID: number;
      parentCategoryName: string;
      categoryGroupID: number | null;
    }>('SELECT * FROM PARENTCATEGORYTABLE')) {
      if (!isRealCategory(row.categoryGroupID)) continue;

      const kind = mapCategoryKind(row.categoryGroupID);
      parentKinds.set(row.parentCategoryTableID, kind);

      const id = await upsertCategory(row.parentCategoryName, kind, null);
      if (!id) continue;

      parentIds.set(row.parentCategoryTableID, id);
      summary.categories += 1;
    }

    const categoryIds = new Map<number, string>();
    for (const row of query<{
      categoryTableID: number;
      childCategoryName: string;
      parentCategoryID: number;
    }>('SELECT * FROM CHILDCATEGORYTABLE')) {
      const parentId = parentIds.get(row.parentCategoryID) ?? null;
      if (!parentId) continue;

      const kind = parentKinds.get(row.parentCategoryID) ?? 'expense';
      const id = await upsertCategory(row.childCategoryName, kind, parentId);
      if (!id) continue;

      categoryIds.set(row.categoryTableID, id);
      summary.categories += 1;
    }

    const payeeIds = new Map<number, string>();
    for (const row of query<{ itemTableID: number; itemName: string }>(
      'SELECT * FROM ITEMTABLE WHERE itemName IS NOT NULL AND itemName <> ""',
    )) {
      const id = await upsertNamed(payees, row.itemName);
      if (!id) continue;

      payeeIds.set(row.itemTableID, id);
      summary.payees += 1;
    }

    const tagIds = new Map<string, string>();
    for (const row of query<{ labelName: string }>(
      'SELECT DISTINCT labelName FROM LABELSTABLE WHERE labelName IS NOT NULL',
    )) {
      const id = await upsertNamed(tags, row.labelName);
      if (!id) continue;

      tagIds.set(row.labelName, id);
      summary.tags += 1;
    }

    const transactionIds = new Map<number, string>();
    const pending: NewTransaction[] = [];

    for (const row of query<{
      transactionsTableID: number;
      amount: number;
      transactionCurrency: string | null;
      conversionRateNew: number | null;
      date: string;
      transactionTypeID: number;
      categoryID: number | null;
      accountID: number;
      accountPairID: number | null;
      itemID: number | null;
      notes: string | null;
      deletedTransaction: number | null;
    }>('SELECT * FROM TRANSACTIONSTABLE')) {
      if (!isActive(row.deletedTransaction)) continue;

      const accountId = accountIds.get(row.accountID);
      const occurredAt = normaliseToIso(row.date);
      const type = mapTransactionType(row.transactionTypeID);

      if (!accountId || !occurredAt || !type) {
        summary.skipped += 1;
        continue;
      }

      const id = newId();
      transactionIds.set(row.transactionsTableID, id);

      pending.push({
        id,
        type,
        amount: row.amount,
        currency: row.transactionCurrency ?? 'UAH',
        fxRate: row.conversionRateNew ?? 1,
        occurredAt,
        accountId,
        counterAccountId: row.accountPairID
          ? (accountIds.get(row.accountPairID) ?? null)
          : null,
        categoryId: row.categoryID
          ? (categoryIds.get(row.categoryID) ?? null)
          : null,
        payeeId: row.itemID ? (payeeIds.get(row.itemID) ?? null) : null,
        note: row.notes,
        source: 'import' as const,
      });

      summary.transactions += 1;
    }

    for (const batch of chunked(pending)) {
      await db.insert(transactions).values(batch);
    }

    const links: { transactionId: string; tagId: string }[] = [];

    for (const row of query<{
      labelName: string | null;
      transactionIDLabels: number | null;
    }>('SELECT labelName, transactionIDLabels FROM LABELSTABLE')) {
      if (!row.labelName || !row.transactionIDLabels) continue;

      const tagId = tagIds.get(row.labelName);
      const transactionId = transactionIds.get(row.transactionIDLabels);
      if (!tagId || !transactionId) continue;

      links.push({ transactionId, tagId });
      summary.tagLinks += 1;
    }

    for (const batch of chunked(links)) {
      await db.insert(transactionTags).values(batch).onConflictDoNothing();
    }

    const [dominant] = query<{ code: string; total: number }>(
      `SELECT accountCurrency AS code, count(*) AS total
       FROM ACCOUNTSTABLE
       WHERE accountCurrency IS NOT NULL
       GROUP BY accountCurrency
       ORDER BY total DESC
       LIMIT 1`,
    );

    if (dominant?.code) summary.baseCurrency = dominant.code;
  } finally {
    source.closeSync();
    discardStagedDatabase();
  }

  return summary;
};
