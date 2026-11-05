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
import { errorName, logger } from '@/lib/log';

const log = logger('import');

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

type Query = <T extends Row>(sql: string) => T[];

interface TypeLook {
  name: string;
  group: AccountGroup;
}

interface AccountMoney {
  currency: string;
  rate: number;
}

interface Named {
  id: string;
  name: string;
}

interface NewCategory {
  id: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
}

interface Context {
  query: Query;
  plan: ImportPlan;
  fallbackCurrency: string;
  summary: ImportSummary;
}

type AccountRow = {
  accountsTableID: number;
  accountName: string;
  accountTypeID: number;
  accountCurrency: string | null;
  accountConversionRateNew: number | null;
  accountHidden: number | null;
};

type TransactionRow = {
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
};

interface Accounts {
  ids: Map<number, string>;
  skipped: Set<number>;
  money: Map<number, AccountMoney>;
}

interface Lookups {
  categoryIds: Map<number, string>;
  itemIds: Map<number, string>;
  tagIds: Map<string, string>;
}

const importCurrencies = async (query: Query): Promise<void> => {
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
};

const readTypeLooks = (query: Query): Map<number, TypeLook> => {
  const typeLooks = new Map<number, TypeLook>();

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

  return typeLooks;
};

const typeResolver = (
  plan: ImportPlan,
  typeLooks: Map<number, TypeLook>,
): ((key: number) => Promise<string | null>) => {
  const typeIds = new Map<number, string>();

  return async (key) => {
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
};

const heldCurrencies = async (): Promise<Map<string, string>> =>
  new Map(
    (
      await db
        .select({ id: accounts.id, currency: accounts.currency })
        .from(accounts)
    ).map((row) => [row.id, row.currency]),
  );

const createAccount = async (
  ctx: Context,
  row: AccountRow,
  typeId: string,
  look: TypeLook | null,
  found: Accounts,
): Promise<void> => {
  const id = newId();
  found.ids.set(row.accountsTableID, id);
  found.money.set(row.accountsTableID, {
    currency: row.accountCurrency ?? ctx.fallbackCurrency,
    rate: row.accountConversionRateNew ?? 1,
  });

  await db.insert(accounts).values({
    id,
    name: row.accountName,
    typeId,
    currency: row.accountCurrency ?? ctx.fallbackCurrency,
    hidden: Boolean(row.accountHidden),
    icon: accountTypeIcon(
      `${row.accountName} ${look?.name ?? ''}`,
      look?.group ?? null,
    ),
  });
  ctx.summary.accounts += 1;
};

const importAccount = async (
  ctx: Context,
  row: AccountRow,
  typeIdFor: (key: number) => Promise<string | null>,
  typeLooks: Map<number, TypeLook>,
  heldCurrency: Map<string, string>,
  found: Accounts,
): Promise<void> => {
  const chosen = accountChoice(ctx.plan, row.accountsTableID);

  if (chosen.kind === 'skip') {
    found.skipped.add(row.accountsTableID);
    return;
  }

  if (chosen.kind === 'existing') {
    found.ids.set(row.accountsTableID, chosen.id);
    found.money.set(row.accountsTableID, {
      currency:
        heldCurrency.get(chosen.id) ??
        row.accountCurrency ??
        ctx.fallbackCurrency,
      rate: row.accountConversionRateNew ?? 1,
    });
    return;
  }

  const typeId = await typeIdFor(row.accountTypeID);

  if (!typeId) {
    found.skipped.add(row.accountsTableID);
    return;
  }

  await createAccount(
    ctx,
    row,
    typeId,
    typeLooks.get(row.accountTypeID) ?? null,
    found,
  );
};

const importAccounts = async (ctx: Context): Promise<Accounts> => {
  const typeLooks = readTypeLooks(ctx.query);
  const typeIdFor = typeResolver(ctx.plan, typeLooks);
  const found: Accounts = {
    ids: new Map(),
    skipped: new Set(),
    money: new Map(),
  };
  const heldCurrency = await heldCurrencies();

  for (const row of ctx.query<AccountRow>('SELECT * FROM ACCOUNTSTABLE')) {
    if (row.accountsTableID <= 0) continue;

    await importAccount(ctx, row, typeIdFor, typeLooks, heldCurrency, found);
  }

  return found;
};

const takeNamed = (
  known: Map<string, string>,
  queue: Named[],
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

const categoryTaker =
  (known: Map<string, string>, queue: NewCategory[]) =>
  (
    rawName: string,
    kind: CategoryKind,
    parentId: string | null,
  ): string | null => {
    const name = rawName.trim();
    if (!name) return null;

    const key = `${kind}:${name.toLowerCase()}`;
    const found = known.get(key);
    if (found) return found;

    const id = newId();
    known.set(key, id);
    queue.push({ id, name, kind, parentId });

    return id;
  };

type TakeCategory = ReturnType<typeof categoryTaker>;

const readParentCategories = (
  ctx: Context,
  takeCategory: TakeCategory,
): {
  parentIds: Map<number, string>;
  parentKinds: Map<number, CategoryKind>;
} => {
  const parentIds = new Map<number, string>();
  const parentKinds = new Map<number, CategoryKind>();

  for (const row of ctx.query<{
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
    ctx.summary.categories += 1;
  }

  return { parentIds, parentKinds };
};

const readCategories = (
  ctx: Context,
  takeCategory: TakeCategory,
): Map<number, string> => {
  const { parentIds, parentKinds } = readParentCategories(ctx, takeCategory);
  const categoryIds = new Map<number, string>();

  for (const row of ctx.query<{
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
    ctx.summary.categories += 1;
  }

  return categoryIds;
};

const readItems = (
  ctx: Context,
  known: Map<string, string>,
  queue: Named[],
): Map<number, string> => {
  const itemIds = new Map<number, string>();
  for (const row of ctx.query<{ itemTableID: number; itemName: string }>(
    'SELECT * FROM ITEMTABLE WHERE itemName IS NOT NULL AND itemName <> ""',
  )) {
    const id = takeNamed(known, queue, row.itemName);
    if (!id) continue;

    itemIds.set(row.itemTableID, id);
    ctx.summary.items += 1;
  }

  return itemIds;
};

const readTags = (
  ctx: Context,
  known: Map<string, string>,
  queue: Named[],
): Map<string, string> => {
  const tagIds = new Map<string, string>();
  for (const row of ctx.query<{ labelName: string }>(
    'SELECT DISTINCT labelName FROM LABELSTABLE WHERE labelName IS NOT NULL',
  )) {
    const id = takeNamed(known, queue, row.labelName);
    if (!id) continue;

    tagIds.set(row.labelName, id);
    ctx.summary.tags += 1;
  }

  return tagIds;
};

const importLookups = async (ctx: Context): Promise<Lookups> => {
  const knownItems = await existingNames(items);
  const knownTags = await existingNames(tags);
  const knownCategories = await existingCategories();

  const newItems: Named[] = [];
  const newTags: Named[] = [];
  const newCategories: NewCategory[] = [];

  const categoryIds = readCategories(
    ctx,
    categoryTaker(knownCategories, newCategories),
  );
  const itemIds = readItems(ctx, knownItems, newItems);
  const tagIds = readTags(ctx, knownTags, newTags);

  for (const batch of chunk(newCategories, NARROW_BATCH)) {
    await db.insert(categories).values(batch);
  }

  for (const batch of chunk(newItems, NARROW_BATCH)) {
    await db.insert(items).values(batch);
  }

  for (const batch of chunk(newTags, NARROW_BATCH)) {
    await db.insert(tags).values(batch);
  }

  return { categoryIds, itemIds, tagIds };
};

const isOrphan = (
  row: TransactionRow,
  type: TransactionType,
  skipped: Set<number>,
): boolean =>
  type === 'transfer' &&
  row.accountPairID !== null &&
  skipped.has(row.accountPairID);

const orphanKind = (row: TransactionRow): TransactionType =>
  row.amount < 0 ? 'expense' : 'income';

const linkedIds = (
  row: TransactionRow,
  type: TransactionType,
  orphan: boolean,
  found: Accounts,
  lookups: Lookups,
): Pick<
  NewTransaction,
  'counterAccountId' | 'transferGroupId' | 'categoryId'
> => ({
  counterAccountId:
    type === 'transfer' || !row.accountPairID
      ? null
      : (found.ids.get(row.accountPairID) ?? null),
  transferGroupId:
    orphan || !row.transferGroupID ? null : String(row.transferGroupID),
  categoryId: row.categoryID
    ? (lookups.categoryIds.get(row.categoryID) ?? null)
    : null,
});

const buildTransaction = (
  ctx: Context,
  row: TransactionRow,
  id: string,
  head: { accountId: string; occurredAt: string; type: TransactionType },
  found: Accounts,
  lookups: Lookups,
): NewTransaction => {
  const money = importedAmount(
    {
      amount: row.amount,
      currency: row.transactionCurrency,
      conversionRate: row.conversionRateNew,
      accountRate: found.money.get(row.accountID)?.rate ?? null,
    },
    ctx.fallbackCurrency,
  );
  const holder = found.money.get(row.accountID);
  const orphan = isOrphan(row, head.type, found.skipped);

  return {
    id,
    type: orphan ? orphanKind(row) : head.type,
    ...money,
    accountAmount: inAccountCurrency({
      amount: money.amount,
      currency: money.currency,
      accountCurrency: holder?.currency ?? money.currency,
      rate: (holder?.rate ?? 1) * money.fxRate,
    }),
    counterAmount: null,
    occurredAt: head.occurredAt,
    accountId: head.accountId,
    ...linkedIds(row, head.type, orphan, found, lookups),
    note: row.notes,
    source: 'import' as const,
  };
};

const transactionHead = (
  row: TransactionRow,
  found: Accounts,
): { accountId: string; occurredAt: string; type: TransactionType } | null => {
  const accountId = found.ids.get(row.accountID);
  const occurredAt = normaliseToIso(row.date);
  const type = mapTransactionType(row.transactionTypeID);

  if (!accountId || !occurredAt || !type) return null;

  return { accountId, occurredAt, type };
};

const importTransactions = async (
  ctx: Context,
  found: Accounts,
  lookups: Lookups,
): Promise<Map<number, string>> => {
  const transactionIds = new Map<number, string>();
  const pending: NewTransaction[] = [];
  const itemLinks: NewTransactionItem[] = [];

  for (const row of ctx.query<TransactionRow>(
    'SELECT * FROM TRANSACTIONSTABLE',
  )) {
    if (!isImportable(row)) continue;

    const head = transactionHead(row, found);

    if (!head) {
      ctx.summary.skipped += 1;
      continue;
    }

    const id = newId();
    transactionIds.set(row.transactionsTableID, id);

    pending.push(buildTransaction(ctx, row, id, head, found, lookups));

    const itemId = row.itemID
      ? (lookups.itemIds.get(row.itemID) ?? null)
      : null;
    if (itemId) itemLinks.push({ id: newId(), transactionId: id, itemId });

    ctx.summary.transactions += 1;
  }

  for (const batch of chunk(pending, TRANSACTION_BATCH)) {
    await db.insert(transactions).values(batch);
  }

  for (const batch of chunk(itemLinks, TRANSACTION_BATCH)) {
    await db.insert(transactionItems).values(batch);
  }

  return transactionIds;
};

const importTagLinks = async (
  ctx: Context,
  tagIds: Map<string, string>,
  transactionIds: Map<number, string>,
): Promise<void> => {
  const links: { transactionId: string; tagId: string }[] = [];

  for (const row of ctx.query<{
    labelName: string | null;
    transactionIDLabels: number | null;
  }>('SELECT labelName, transactionIDLabels FROM LABELSTABLE')) {
    if (!row.labelName || !row.transactionIDLabels) continue;

    const tagId = tagIds.get(row.labelName);
    const transactionId = transactionIds.get(row.transactionIDLabels);
    if (!tagId || !transactionId) continue;

    links.push({ transactionId, tagId });
    ctx.summary.tagLinks += 1;
  }

  for (const batch of chunk(links, NARROW_BATCH)) {
    await db.insert(transactionTags).values(batch).onConflictDoNothing();
  }
};

const readBaseCurrency = (ctx: Context): void => {
  const [declared] = ctx.query<{ defaultSettings: string | null }>(
    'SELECT defaultSettings FROM SETTINGSTABLE WHERE settingsTableID = 1',
  );

  const tallies = ctx.query<{ code: string | null; total: number }>(
    `SELECT accountCurrency AS code, count(*) AS total
       FROM ACCOUNTSTABLE
       WHERE accountCurrency IS NOT NULL
       GROUP BY accountCurrency
       ORDER BY total DESC`,
  );

  const base = fydbBaseCurrency(declared?.defaultSettings ?? null, tallies);
  if (base) ctx.summary.baseCurrency = base;
};

export const importBluecoins = async (
  fallbackCurrency: string,
  plan: ImportPlan,
): Promise<ImportSummary> => {
  const source = openDatabaseSync(IMPORT_FILE, {}, DATABASE_DIRECTORY);
  const summary = emptySummary();

  try {
    const ctx: Context = {
      query: <T extends Row>(sql: string): T[] => source.getAllSync<T>(sql),
      plan,
      fallbackCurrency,
      summary,
    };

    await importCurrencies(ctx.query);
    const found = await importAccounts(ctx);
    const lookups = await importLookups(ctx);
    const transactionIds = await importTransactions(ctx, found, lookups);
    await importTagLinks(ctx, lookups.tagIds, transactionIds);
    readBaseCurrency(ctx);
  } catch (failure) {
    log.error('bluecoins.failed', { error: errorName(failure) });
    throw failure;
  } finally {
    source.closeSync();
    discardStagedImport();
  }

  log.info('bluecoins.done', {
    accounts: summary.accounts,
    categories: summary.categories,
    items: summary.items,
    tags: summary.tags,
    tagLinks: summary.tagLinks,
    transactions: summary.transactions,
    skipped: summary.skipped,
  });

  return summary;
};
