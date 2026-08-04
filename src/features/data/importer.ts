import { eq } from 'drizzle-orm';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';

import {
  accountTypes,
  accounts,
  categories,
  currencies,
  db,
  payees,
  tags,
  transactions,
} from '@/lib/db';
import { normaliseToIso } from '@/lib/time';
import {
  emptySummary,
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

interface Row {
  [column: string]: string | number | null;
}

/**
 * expo-sqlite can only open databases inside its own SQLite directory, so a
 * picked file is copied there first. The copy is removed afterwards.
 */
const stageDatabase = (uri: string) => {
  const directory = new Directory(Paths.join(Paths.document, 'SQLite'));
  if (!directory.exists) directory.create({ intermediates: true });

  const target = new File(directory, IMPORT_FILE);
  if (target.exists) target.delete();

  void new File(uri).copy(target);
  return openDatabaseSync(IMPORT_FILE);
};

const discardStagedDatabase = () => {
  const target = new File(Paths.join(Paths.document, 'SQLite', IMPORT_FILE));
  if (target.exists) target.delete();
};

export const pickDatabase = async (): Promise<string | null> => {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    type: '*/*',
  });

  if (result.canceled) return null;
  return result.assets[0]?.uri ?? null;
};

export const importBluecoins = async (uri: string): Promise<ImportSummary> => {
  const source = stageDatabase(uri);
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
    for (const row of query<{
      parentCategoryTableID: number;
      parentCategoryName: string;
    }>('SELECT * FROM PARENTCATEGORYTABLE')) {
      const id = newId();
      parentIds.set(row.parentCategoryTableID, id);
      await db
        .insert(categories)
        .values({ id, name: row.parentCategoryName, kind: 'expense' });
      summary.categories += 1;
    }

    const categoryIds = new Map<number, string>();
    for (const row of query<{
      categoryTableID: number;
      childCategoryName: string;
      parentCategoryID: number;
    }>('SELECT * FROM CHILDCATEGORYTABLE')) {
      const id = newId();
      categoryIds.set(row.categoryTableID, id);
      await db.insert(categories).values({
        id,
        name: row.childCategoryName,
        kind: 'expense',
        parentId: parentIds.get(row.parentCategoryID) ?? null,
      });
      summary.categories += 1;
    }

    // A name that already exists is skipped by the insert, so the id has to
    // come back from the returning clause rather than being assumed. Trusting
    // the generated id here is what produced foreign key failures later.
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

    for (const row of query<{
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

      await db.insert(transactions).values({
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
        source: 'import',
      });

      summary.transactions += 1;
    }
  } finally {
    source.closeSync();
    discardStagedDatabase();
  }

  return summary;
};
