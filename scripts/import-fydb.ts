import { Database } from 'bun:sqlite';

import { openOsbDatabase } from './lib/open-db';
import {
  accountTypes,
  accounts,
  categories,
  currencies,
  payees,
  tags,
  transactionTags,
  transactions,
  type TransactionType,
} from '../src/lib/db/schema';
import { microsFromRaw } from '../src/lib/money';
import { normaliseToIso } from '../src/lib/time';

const SOURCE = process.argv[2] ?? 'scripts/data/bluecoins.fydb';
const OUTPUT = process.argv[3] ?? 'scripts/data/osb.db';

const TYPE_BY_ID: Record<number, TransactionType> = {
  2: 'opening',
  3: 'expense',
  4: 'income',
  5: 'transfer',
};

// Bluecoins does not use 0/1 here: 6 marks an active row and 5 a trashed one.
const ACTIVE_TRANSACTION = 6;

const GROUP_BY_ID: Record<number, 'asset' | 'liability' | 'unaccounted'> = {
  0: 'unaccounted',
  1: 'asset',
  2: 'liability',
};

interface Row {
  [key: string]: string | number | null;
}

const importFydb = async () => {
  const source = new Database(SOURCE, { readonly: true });
  const { db, sqlite } = openOsbDatabase(OUTPUT);

  const query = <T = Row>(sql: string): T[] => source.query(sql).all() as T[];

  const currencyCodes = new Set<string>();
  for (const row of query<{ code: string | null }>(
    'SELECT DISTINCT transactionCurrency AS code FROM TRANSACTIONSTABLE UNION SELECT DISTINCT accountCurrency FROM ACCOUNTSTABLE',
  )) {
    if (row.code) currencyCodes.add(row.code);
  }

  await db
    .insert(currencies)
    .values([...currencyCodes].map((code) => ({ code, name: code })))
    .onConflictDoNothing();

  const typeIds = new Map<number, string>();
  for (const row of query<{
    accountTypeTableID: number;
    accountTypeName: string;
    accountingGroupID: number;
  }>(
    'SELECT accountTypeTableID, accountTypeName, accountingGroupID FROM ACCOUNTTYPETABLE',
  )) {
    const id = crypto.randomUUID();
    typeIds.set(row.accountTypeTableID, id);
    await db.insert(accountTypes).values({
      id,
      name: row.accountTypeName,
      group: GROUP_BY_ID[row.accountingGroupID] ?? 'unaccounted',
    });
  }

  const accountIds = new Map<number, string>();
  for (const row of query<{
    accountsTableID: number;
    accountName: string;
    accountTypeID: number;
    accountCurrency: string | null;
    accountHidden: number | null;
    creditLimit: number | null;
  }>('SELECT * FROM ACCOUNTSTABLE')) {
    const typeId = typeIds.get(row.accountTypeID);
    if (!typeId) continue;

    const id = crypto.randomUUID();
    accountIds.set(row.accountsTableID, id);
    await db.insert(accounts).values({
      id,
      name: row.accountName,
      typeId,
      currency: row.accountCurrency ?? 'UAH',
      creditLimit: row.creditLimit ? microsFromRaw(row.creditLimit) : null,
      hidden: Boolean(row.accountHidden),
    });
  }

  const categoryIds = new Map<number, string>();
  const parentIds = new Map<number, string>();

  for (const row of query<{
    parentCategoryTableID: number;
    parentCategoryName: string;
  }>(
    'SELECT parentCategoryTableID, parentCategoryName FROM PARENTCATEGORYTABLE',
  )) {
    const id = crypto.randomUUID();
    parentIds.set(row.parentCategoryTableID, id);
    await db
      .insert(categories)
      .values({ id, name: row.parentCategoryName, kind: 'expense' });
  }

  for (const row of query<{
    categoryTableID: number;
    childCategoryName: string;
    parentCategoryID: number;
    childCategoryIcon: string | null;
  }>('SELECT * FROM CHILDCATEGORYTABLE')) {
    const id = crypto.randomUUID();
    categoryIds.set(row.categoryTableID, id);
    await db.insert(categories).values({
      id,
      name: row.childCategoryName,
      kind: 'expense',
      parentId: parentIds.get(row.parentCategoryID) ?? null,
      icon: row.childCategoryIcon,
    });
  }

  const payeeIds = new Map<number, string>();
  for (const row of query<{ itemTableID: number; itemName: string }>(
    'SELECT itemTableID, itemName FROM ITEMTABLE WHERE itemName IS NOT NULL AND itemName <> ""',
  )) {
    const id = crypto.randomUUID();
    payeeIds.set(row.itemTableID, id);
    await db
      .insert(payees)
      .values({ id, name: row.itemName })
      .onConflictDoNothing();
  }

  const tagIds = new Map<string, string>();
  for (const row of query<{ labelName: string }>(
    'SELECT DISTINCT labelName FROM LABELSTABLE WHERE labelName IS NOT NULL',
  )) {
    const id = crypto.randomUUID();
    tagIds.set(row.labelName, id);
    await db
      .insert(tags)
      .values({ id, name: row.labelName })
      .onConflictDoNothing();
  }

  const transactionIds = new Map<number, string>();
  let imported = 0;
  let skipped = 0;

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
    transferGroupID: number | null;
    deletedTransaction: number | null;
  }>(
    `SELECT * FROM TRANSACTIONSTABLE WHERE deletedTransaction = ${ACTIVE_TRANSACTION}`,
  )) {
    const accountId = accountIds.get(row.accountID);
    const occurredAt = normaliseToIso(row.date);
    const type = TYPE_BY_ID[row.transactionTypeID];

    if (!accountId || !occurredAt || !type) {
      skipped += 1;
      continue;
    }

    const id = crypto.randomUUID();
    transactionIds.set(row.transactionsTableID, id);

    await db.insert(transactions).values({
      id,
      type,
      amount: microsFromRaw(row.amount),
      currency: row.transactionCurrency ?? 'UAH',
      fxRate: row.conversionRateNew ?? 1,
      occurredAt,
      accountId,
      counterAccountId: row.accountPairID
        ? (accountIds.get(row.accountPairID) ?? null)
        : null,
      transferGroupId: row.transferGroupID ? String(row.transferGroupID) : null,
      categoryId: row.categoryID
        ? (categoryIds.get(row.categoryID) ?? null)
        : null,
      payeeId: row.itemID ? (payeeIds.get(row.itemID) ?? null) : null,
      note: row.notes,
      source: 'import',
    });

    imported += 1;
  }

  for (const row of query<{ labelName: string; transactionIDLabels: number }>(
    'SELECT labelName, transactionIDLabels FROM LABELSTABLE',
  )) {
    const tagId = tagIds.get(row.labelName);
    const transactionId = transactionIds.get(row.transactionIDLabels);
    if (!tagId || !transactionId) continue;

    await db
      .insert(transactionTags)
      .values({ tagId, transactionId })
      .onConflictDoNothing();
  }

  source.close();
  sqlite.close();

  console.log(`Imported ${SOURCE} -> ${OUTPUT}`);
  console.log(
    `  ${accountIds.size} accounts, ${categoryIds.size + parentIds.size} categories, ` +
      `${payeeIds.size} payees, ${tagIds.size} tags`,
  );
  console.log(`  ${imported} transactions imported, ${skipped} skipped`);
};

await importFydb();
