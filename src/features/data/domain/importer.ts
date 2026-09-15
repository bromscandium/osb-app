import { openDatabaseSync } from 'expo-sqlite';

import {
  accountTypes,
  accounts,
  categories,
  currencies,
  db,
  items,
  transactionItems,
  tags,
  transactionTags,
  transactions,
  type CategoryKind,
  type NewTransaction,
  type NewTransactionItem,
  type TransactionType,
} from '@/lib/db';
import { accountTypeIcon } from '@/features/accounts/domain/type-icon';
import { spendableType } from '@/features/accounts/domain/spendable';
import type { AccountGroup } from '@/lib/db/schema/account-types';
import { normaliseToIso } from '@/lib/time';
import { inAccountCurrency } from '@/features/transactions/domain/account-amount';
import { importedAmount } from './fydb-amounts';
import { isImportable } from './fydb-rows';
import { fydbBaseCurrency } from './fydb-base-currency';
import {
  DATABASE_DIRECTORY,
  IMPORT_FILE,
  discardStagedImport,
} from './staging';
import { accountChoice, typeChoice, type ImportPlan } from './import-plan';
import {
  emptySummary,
  isRealCategory,
  mapCategoryKind,
  mapAccountGroup,
  mapTransactionType,
  type ImportSummary,
} from './fydb-mapping';
import { newId } from '@/lib/id';
import { batchSize, chunk } from './batching';

type NamedTable = typeof items | typeof tags;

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

export const importBluecoins = async (
  fallbackCurrency: string,
  plan: ImportPlan,
): Promise<ImportSummary> => {
  const source = openDatabaseSync(IMPORT_FILE, {}, DATABASE_DIRECTORY);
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
    const typeLooks = new Map<number, { name: string; group: AccountGroup }>();

    for (const row of query<{
      accountTypeTableID: number;
      accountTypeName: string;
      accountingGroupID: number;
    }>('SELECT * FROM ACCOUNTTYPETABLE')) {
      const group = mapAccountGroup(row.accountingGroupID);

      typeLooks.set(row.accountTypeTableID, {
        name: row.accountTypeName,
        group,
      });
    }

    const typeIdFor = async (key: number): Promise<string | null> => {
      const made = typeIds.get(key);
      if (made) return made;

      const look = typeLooks.get(key);
      if (!look) return null;

      const chosen = typeChoice(plan, key);

      if (chosen.kind === 'skip') return null;

      if (chosen.kind === 'existing') {
        typeIds.set(key, chosen.id);

        return chosen.id;
      }

      const id = newId();
      typeIds.set(key, id);

      await db.insert(accountTypes).values({
        id,
        name: look.name,
        group: look.group,
        icon: accountTypeIcon(look.name, look.group),
        spendable: spendableType(look.name, look.group),
      });

      return id;
    };

    const accountIds = new Map<number, string>();
    const skipped = new Set<number>();
    const accountMoney = new Map<number, { currency: string; rate: number }>();
    const heldCurrency = new Map(
      (
        await db
          .select({ id: accounts.id, currency: accounts.currency })
          .from(accounts)
      ).map((row) => [row.id, row.currency]),
    );

    for (const row of query<{
      accountsTableID: number;
      accountName: string;
      accountTypeID: number;
      accountCurrency: string | null;
      accountConversionRateNew: number | null;
      accountHidden: number | null;
    }>('SELECT * FROM ACCOUNTSTABLE')) {
      if (row.accountsTableID <= 0) continue;

      const chosen = accountChoice(plan, row.accountsTableID);

      if (chosen.kind === 'skip') {
        skipped.add(row.accountsTableID);
        continue;
      }

      if (chosen.kind === 'existing') {
        accountIds.set(row.accountsTableID, chosen.id);
        accountMoney.set(row.accountsTableID, {
          currency:
            heldCurrency.get(chosen.id) ??
            row.accountCurrency ??
            fallbackCurrency,
          rate: row.accountConversionRateNew ?? 1,
        });
        continue;
      }

      const typeId = await typeIdFor(row.accountTypeID);

      if (!typeId) {
        skipped.add(row.accountsTableID);
        continue;
      }

      const id = newId();
      accountIds.set(row.accountsTableID, id);
      accountMoney.set(row.accountsTableID, {
        currency: row.accountCurrency ?? fallbackCurrency,
        rate: row.accountConversionRateNew ?? 1,
      });
      const look = typeLooks.get(row.accountTypeID) ?? null;

      await db.insert(accounts).values({
        id,
        name: row.accountName,
        typeId,
        currency: row.accountCurrency ?? fallbackCurrency,
        hidden: Boolean(row.accountHidden),
        icon: accountTypeIcon(
          `${row.accountName} ${look?.name ?? ''}`,
          look?.group ?? null,
        ),
      });
      summary.accounts += 1;
    }

    const knownItems = await existingNames(items);
    const knownTags = await existingNames(tags);
    const knownCategories = await existingCategories();

    const newItems: { id: string; name: string }[] = [];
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

    const itemIds = new Map<number, string>();
    for (const row of query<{ itemTableID: number; itemName: string }>(
      'SELECT * FROM ITEMTABLE WHERE itemName IS NOT NULL AND itemName <> ""',
    )) {
      const id = takeNamed(knownItems, newItems, row.itemName);
      if (!id) continue;

      itemIds.set(row.itemTableID, id);
      summary.items += 1;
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

    for (const batch of chunk(newItems, NARROW_BATCH)) {
      await db.insert(items).values(batch);
    }

    for (const batch of chunk(newTags, NARROW_BATCH)) {
      await db.insert(tags).values(batch);
    }

    const transactionIds = new Map<number, string>();
    const pending: NewTransaction[] = [];
    const itemLinks: NewTransactionItem[] = [];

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
      const orphan =
        type === 'transfer' &&
        row.accountPairID !== null &&
        skipped.has(row.accountPairID);
      const kind: TransactionType = orphan
        ? row.amount < 0
          ? 'expense'
          : 'income'
        : type;

      pending.push({
        id,
        type: kind,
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
        transferGroupId:
          orphan || !row.transferGroupID ? null : String(row.transferGroupID),
        categoryId: row.categoryID
          ? (categoryIds.get(row.categoryID) ?? null)
          : null,
        note: row.notes,
        source: 'import' as const,
      });

      const itemId = row.itemID ? (itemIds.get(row.itemID) ?? null) : null;
      if (itemId) itemLinks.push({ id: newId(), transactionId: id, itemId });

      summary.transactions += 1;
    }

    for (const batch of chunk(pending, TRANSACTION_BATCH)) {
      await db.insert(transactions).values(batch);
    }

    for (const batch of chunk(itemLinks, TRANSACTION_BATCH)) {
      await db.insert(transactionItems).values(batch);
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
    discardStagedImport();
  }

  return summary;
};
