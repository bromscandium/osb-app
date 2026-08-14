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
import { accountTypeIcon } from '@/features/accounts/domain/type-icon';
import { normaliseToIso } from '@/lib/time';
import { inAccountCurrency } from '@/features/transactions/domain/account-amount';
import { importedAmount } from './fydb-amounts';
import { isImportable } from './fydb-rows';
import { fydbBaseCurrency } from './fydb-base-currency';
import { DATABASE_DIRECTORY, sqliteDirectory, stageFile } from './staging';
import {
  emptySummary,
  isRealCategory,
  mapCategoryKind,
  mapAccountGroup,
  mapTransactionType,
  type ImportSummary,
} from './fydb-mapping';
import { newId } from '@/lib/id';
import { sameType } from '@/features/accounts/domain/type-names';
import { batchSize, chunk } from './batching';

const IMPORT_FILE = 'osb-import.db';

type NamedTable = typeof payees | typeof tags;

const existingNames = async (table: NamedTable): Promise<Map<string, string>> =>
  new Map(
    (await db.select({ id: table.id, name: table.name }).from(table)).map(
      (row) => [row.name.trim().toLowerCase(), row.id],
    ),
  );

const existingCategories = async (): Promise<Map<string, string>> =>
  new Map(
    (
      await db
        .select({
          id: categories.id,
          name: categories.name,
          kind: categories.kind,
        })
        .from(categories)
    ).map((row) => [`${row.kind}:${row.name.trim().toLowerCase()}`, row.id]),
  );

const TRANSACTION_BATCH = batchSize(24);
const NARROW_BATCH = batchSize(4);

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

export const importBluecoins = async (
  picked: File,
  fallbackCurrency: string,
): Promise<ImportSummary> => {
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

    const known = await db
      .select({ id: accountTypes.id, name: accountTypes.name })
      .from(accountTypes);

    const typeIds = new Map<number, string>();
    for (const row of query<{
      accountTypeTableID: number;
      accountTypeName: string;
      accountingGroupID: number;
    }>('SELECT * FROM ACCOUNTTYPETABLE')) {
      const mine = known.find((type) =>
        sameType(type.name, row.accountTypeName),
      );

      if (mine) {
        typeIds.set(row.accountTypeTableID, mine.id);
        continue;
      }

      const id = newId();
      typeIds.set(row.accountTypeTableID, id);
      const group = mapAccountGroup(row.accountingGroupID);

      await db.insert(accountTypes).values({
        id,
        name: row.accountTypeName,
        group,
        icon: accountTypeIcon(row.accountTypeName, group),
      });

      known.push({ id, name: row.accountTypeName });
    }

    const accountIds = new Map<number, string>();
    const accountMoney = new Map<number, { currency: string; rate: number }>();
    for (const row of query<{
      accountsTableID: number;
      accountName: string;
      accountTypeID: number;
      accountCurrency: string | null;
      accountConversionRateNew: number | null;
      accountHidden: number | null;
    }>('SELECT * FROM ACCOUNTSTABLE')) {
      const typeId = typeIds.get(row.accountTypeID);
      if (!typeId || row.accountsTableID <= 0) continue;

      const id = newId();
      accountIds.set(row.accountsTableID, id);
      accountMoney.set(row.accountsTableID, {
        currency: row.accountCurrency ?? fallbackCurrency,
        rate: row.accountConversionRateNew ?? 1,
      });
      await db.insert(accounts).values({
        id,
        name: row.accountName,
        typeId,
        currency: row.accountCurrency ?? fallbackCurrency,
        hidden: Boolean(row.accountHidden),
      });
      summary.accounts += 1;
    }

    const knownPayees = await existingNames(payees);
    const knownTags = await existingNames(tags);
    const knownCategories = await existingCategories();

    const newPayees: { id: string; name: string }[] = [];
    const newTags: { id: string; name: string }[] = [];
    const newCategories: {
      id: string;
      name: string;
      kind: CategoryKind;
      parentId: string | null;
    }[] = [];

    const takeNamed = (
      known: Map<string, string>,
      queue: { id: string; name: string }[],
      rawName: string,
    ): string | null => {
      const name = rawName.trim();
      if (!name) return null;

      const key = name.toLowerCase();
      const found = known.get(key);
      if (found) return found;

      const id = newId();
      known.set(key, id);
      queue.push({ id, name });

      return id;
    };

    const takeCategory = (
      rawName: string,
      kind: CategoryKind,
      parentId: string | null,
    ): string | null => {
      const name = rawName.trim();
      if (!name) return null;

      const key = `${kind}:${name.toLowerCase()}`;
      const found = knownCategories.get(key);
      if (found) return found;

      const id = newId();
      knownCategories.set(key, id);
      newCategories.push({ id, name, kind, parentId });

      return id;
    };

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

      const id = takeCategory(row.parentCategoryName, kind, null);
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
      const id = takeCategory(row.childCategoryName, kind, parentId);
      if (!id) continue;

      categoryIds.set(row.categoryTableID, id);
      summary.categories += 1;
    }

    const payeeIds = new Map<number, string>();
    for (const row of query<{ itemTableID: number; itemName: string }>(
      'SELECT * FROM ITEMTABLE WHERE itemName IS NOT NULL AND itemName <> ""',
    )) {
      const id = takeNamed(knownPayees, newPayees, row.itemName);
      if (!id) continue;

      payeeIds.set(row.itemTableID, id);
      summary.payees += 1;
    }

    const tagIds = new Map<string, string>();
    for (const row of query<{ labelName: string }>(
      'SELECT DISTINCT labelName FROM LABELSTABLE WHERE labelName IS NOT NULL',
    )) {
      const id = takeNamed(knownTags, newTags, row.labelName);
      if (!id) continue;

      tagIds.set(row.labelName, id);
      summary.tags += 1;
    }

    for (const batch of chunk(newCategories, NARROW_BATCH)) {
      await db.insert(categories).values(batch);
    }

    for (const batch of chunk(newPayees, NARROW_BATCH)) {
      await db.insert(payees).values(batch);
    }

    for (const batch of chunk(newTags, NARROW_BATCH)) {
      await db.insert(tags).values(batch);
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
      status: number | null;
      transferGroupID: number | null;
    }>('SELECT * FROM TRANSACTIONSTABLE')) {
      if (!isImportable(row)) continue;

      const accountId = accountIds.get(row.accountID);
      const occurredAt = normaliseToIso(row.date);
      const type = mapTransactionType(row.transactionTypeID);

      if (!accountId || !occurredAt || !type) {
        summary.skipped += 1;
        continue;
      }

      const id = newId();
      transactionIds.set(row.transactionsTableID, id);

      const money = importedAmount(
        {
          amount: row.amount,
          currency: row.transactionCurrency,
          conversionRate: row.conversionRateNew,
          accountRate: accountMoney.get(row.accountID)?.rate ?? null,
        },
        fallbackCurrency,
      );
      const holder = accountMoney.get(row.accountID);

      pending.push({
        id,
        type,
        ...money,
        accountAmount: inAccountCurrency({
          amount: money.amount,
          currency: money.currency,
          accountCurrency: holder?.currency ?? money.currency,
          rate: (holder?.rate ?? 1) * money.fxRate,
        }),
        counterAmount: null,
        occurredAt,
        accountId,
        counterAccountId:
          type === 'transfer' || !row.accountPairID
            ? null
            : (accountIds.get(row.accountPairID) ?? null),
        transferGroupId: row.transferGroupID
          ? String(row.transferGroupID)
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

    for (const batch of chunk(pending, TRANSACTION_BATCH)) {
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

    for (const batch of chunk(links, NARROW_BATCH)) {
      await db.insert(transactionTags).values(batch).onConflictDoNothing();
    }

    const [declared] = query<{ defaultSettings: string | null }>(
      'SELECT defaultSettings FROM SETTINGSTABLE WHERE settingsTableID = 1',
    );

    const tallies = query<{ code: string | null; total: number }>(
      `SELECT accountCurrency AS code, count(*) AS total
       FROM ACCOUNTSTABLE
       WHERE accountCurrency IS NOT NULL
       GROUP BY accountCurrency
       ORDER BY total DESC`,
    );

    const base = fydbBaseCurrency(declared?.defaultSettings ?? null, tallies);
    if (base) summary.baseCurrency = base;
  } finally {
    source.closeSync();
    discardStagedDatabase();
  }

  return summary;
};
