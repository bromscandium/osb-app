import { beforeAll, describe, expect, it, mock } from 'bun:test';
import { Database } from 'bun:sqlite';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { seedMinimal, mockLedger } from './helpers';

const { db } = mockLedger();

const source = { file: new Database(':memory:'), closed: 0 };

void mock.module('expo-sqlite', () => ({
  openDatabaseSync: () => ({
    getAllSync: (sql: string) => source.file.query(sql).all(),
    closeSync: () => {
      source.closed += 1;
    },
  }),
}));

void mock.module('expo-file-system', () => {
  class Entry {
    readonly uri: string;
    readonly exists = false;

    constructor(parent: { uri: string } | string, name: string) {
      this.uri = `${typeof parent === 'string' ? parent : parent.uri}/${name}`;
    }

    create(): void {
      return;
    }

    delete(): void {
      return;
    }
  }

  return { Directory: Entry, File: Entry, Paths: { document: 'doc' } };
});

const { importBluecoins } = await import('@/features/data/domain/importer');

const { accountId: heldAccount, typeId: heldType } = await seedMinimal(db);

const FYDB = `
CREATE TABLE SETTINGSTABLE (settingsTableID INTEGER, defaultSettings TEXT);
CREATE TABLE ACCOUNTTYPETABLE (accountTypeTableID INTEGER, accountTypeName TEXT, accountingGroupID INTEGER);
CREATE TABLE ACCOUNTSTABLE (accountsTableID INTEGER, accountName TEXT, accountTypeID INTEGER, accountCurrency TEXT, accountConversionRateNew REAL, accountHidden INTEGER);
CREATE TABLE PARENTCATEGORYTABLE (parentCategoryTableID INTEGER, parentCategoryName TEXT, categoryGroupID INTEGER);
CREATE TABLE CHILDCATEGORYTABLE (categoryTableID INTEGER, childCategoryName TEXT, parentCategoryID INTEGER);
CREATE TABLE ITEMTABLE (itemTableID INTEGER, itemName TEXT);
CREATE TABLE LABELSTABLE (labelName TEXT, transactionIDLabels INTEGER);
CREATE TABLE TRANSACTIONSTABLE (transactionsTableID INTEGER, amount REAL, transactionCurrency TEXT, conversionRateNew REAL, date TEXT, transactionTypeID INTEGER, categoryID INTEGER, accountID INTEGER, accountPairID INTEGER, itemID INTEGER, notes TEXT, deletedTransaction INTEGER, status INTEGER, transferGroupID INTEGER);
INSERT INTO SETTINGSTABLE VALUES (1, 'uah');
INSERT INTO ACCOUNTTYPETABLE VALUES (1, 'Cash', 1), (2, 'Card', 1), (3, 'Loan', 2);
INSERT INTO ACCOUNTSTABLE VALUES
  (-1, 'Placeholder', 1, 'UAH', 1, 0),
  (1, 'Wallet', 1, NULL, NULL, 1),
  (2, 'Mapped', 2, 'USD', 40, 0),
  (3, 'Dropped', 1, 'UAH', 1, 0),
  (4, 'Typeless', 9, 'UAH', 1, 0),
  (5, 'Loan', 3, 'UAH', 1, 0),
  (6, 'Wallet two', 1, 'UAH', 1, 0);
INSERT INTO PARENTCATEGORYTABLE VALUES (1, 'Food', 3), (2, 'Salary', 2), (3, 'System', 1), (4, '   ', 3);
INSERT INTO CHILDCATEGORYTABLE VALUES (10, 'Groceries', 1), (11, 'Bonus', 2), (12, 'Orphan', 9), (13, '  ', 1), (14, 'Blank parent', 4);
INSERT INTO ITEMTABLE VALUES (1, 'Bread'), (2, 'Milk'), (3, '   ');
INSERT INTO LABELSTABLE VALUES ('trip', 1), ('trip', 2), ('home', NULL), ('home', 999), (NULL, 1), ('  ', 1);
INSERT INTO TRANSACTIONSTABLE VALUES
  (1, -50000000, 'UAH', 1, '2026-01-01 10:00:00', 3, 10, 1, NULL, 1, 'bread run', 6, NULL, NULL),
  (2, 1000000000, 'UAH', 1, '2026-01-02 10:00:00', 4, 11, 6, 1, 2, NULL, 6, NULL, NULL),
  (3, -20000000, 'UAH', 1, '2026-01-03 10:00:00', 5, NULL, 1, 3, NULL, NULL, 6, NULL, 77),
  (4, -30000000, 'UAH', 1, '2026-01-04 10:00:00', 5, NULL, 1, 6, NULL, NULL, 6, NULL, 88),
  (5, -10000000, 'USD', 1, '2026-01-05 10:00:00', 3, 999, 2, NULL, 999, NULL, 6, NULL, NULL),
  (6, -1, 'UAH', 1, '2026-01-06 10:00:00', 3, NULL, 1, NULL, NULL, NULL, 5, NULL, NULL),
  (7, -1, 'UAH', 1, '2026-01-07 10:00:00', 3, NULL, 1, NULL, NULL, NULL, 6, 3, NULL),
  (8, -1, 'UAH', 1, '2026-01-08 10:00:00', 3, NULL, 3, NULL, NULL, NULL, 6, NULL, NULL),
  (9, -1, 'UAH', 1, 'not a date', 3, NULL, 1, NULL, NULL, NULL, 6, NULL, NULL),
  (10, -1, 'UAH', 1, '2026-01-10 10:00:00', 42, NULL, 1, NULL, NULL, NULL, 6, NULL, NULL),
  (11, 25000000, 'UAH', 1, '2026-01-11 10:00:00', 5, NULL, 1, 3, NULL, NULL, 6, NULL, 99);
`;

const existingFood = crypto.randomUUID();
const existingMilk = crypto.randomUUID();

let summary: Awaited<ReturnType<typeof importBluecoins>>;

const accountNamed = async (name: string) => {
  const [row] = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.name, name));

  return row ?? null;
};

const idOf = async (
  table: typeof schema.accounts | typeof schema.categories,
  name: string,
): Promise<string> => {
  const [row] = await db
    .select({ id: table.id })
    .from(table)
    .where(eq(table.name, name));

  if (!row) throw new Error(name);
  return row.id;
};

const transactionsNoted = async () =>
  db.select().from(schema.transactions).orderBy(schema.transactions.occurredAt);

beforeAll(async () => {
  source.file.run(FYDB);

  await db
    .insert(schema.categories)
    .values({ id: existingFood, name: ' food ', kind: 'expense' });
  await db.insert(schema.items).values({ id: existingMilk, name: 'MILK' });

  summary = await importBluecoins('EUR', {
    accounts: {
      2: { kind: 'existing', id: heldAccount },
      3: { kind: 'skip' },
    },
    types: { 3: { kind: 'skip' }, 2: { kind: 'existing', id: heldType } },
  });
});

describe('importBluecoins', () => {
  it('reports what it brought in and what it left out', () => {
    expect(summary).toEqual({
      accounts: 2,
      categories: 4,
      items: 2,
      tags: 2,
      tagLinks: 2,
      transactions: 6,
      skipped: 3,
      baseCurrency: 'UAH',
    });
    expect(source.closed).toBe(1);
  });

  it('creates new accounts with the file currency as fallback', async () => {
    const wallet = await accountNamed('Wallet');

    expect(wallet?.currency).toBe('UAH');
    expect(wallet?.hidden).toBe(true);
    expect(await accountNamed('Wallet two')).not.toBeNull();
  });

  it('leaves skipped, typeless and placeholder accounts out', async () => {
    for (const name of [
      'Placeholder',
      'Mapped',
      'Dropped',
      'Typeless',
      'Loan',
    ]) {
      expect(await accountNamed(name)).toBeNull();
    }

    const types = await db.select().from(schema.accountTypes);
    expect(types.map((type) => type.name).sort()).toEqual(['Bank', 'Cash']);
  });

  it('reuses categories and items that already exist', async () => {
    const cats = await db.select().from(schema.categories);
    const names = cats.map((cat) => `${cat.kind}:${cat.name}`).sort();

    expect(names).toEqual([
      'expense: food ',
      'expense:Groceries',
      'income:Bonus',
      'income:Salary',
    ]);
    expect(cats.find((cat) => cat.name === 'Groceries')?.parentId).toBe(
      existingFood,
    );

    const held = await db.select().from(schema.items);
    expect(held.map((item) => item.name).sort()).toEqual(['Bread', 'MILK']);
  });

  it('writes each transaction with its links', async () => {
    const rows = await transactionsNoted();
    const wallet = await idOf(schema.accounts, 'Wallet');
    const walletTwo = await idOf(schema.accounts, 'Wallet two');
    const groceries = await idOf(schema.categories, 'Groceries');
    const bonus = await idOf(schema.categories, 'Bonus');

    expect(rows.map((row) => [row.type, row.amount])).toEqual([
      ['expense', -50000000],
      ['income', 1000000000],
      ['expense', -20000000],
      ['transfer', -30000000],
      ['expense', -10000000],
      ['income', 25000000],
    ]);

    expect(
      rows.map((row) => ({
        accountId: row.accountId,
        categoryId: row.categoryId,
        counterAccountId: row.counterAccountId,
        transferGroupId: row.transferGroupId,
        note: row.note,
        source: row.source,
      })),
    ).toEqual([
      {
        accountId: wallet,
        categoryId: groceries,
        counterAccountId: null,
        transferGroupId: null,
        note: 'bread run',
        source: 'import',
      },
      {
        accountId: walletTwo,
        categoryId: bonus,
        counterAccountId: wallet,
        transferGroupId: null,
        note: null,
        source: 'import',
      },
      {
        accountId: wallet,
        categoryId: null,
        counterAccountId: null,
        transferGroupId: null,
        note: null,
        source: 'import',
      },
      {
        accountId: wallet,
        categoryId: null,
        counterAccountId: null,
        transferGroupId: '88',
        note: null,
        source: 'import',
      },
      {
        accountId: heldAccount,
        categoryId: null,
        counterAccountId: null,
        transferGroupId: null,
        note: null,
        source: 'import',
      },
      {
        accountId: wallet,
        categoryId: null,
        counterAccountId: null,
        transferGroupId: null,
        note: null,
        source: 'import',
      },
    ]);
  });

  it('links items and tags to the transactions that carry them', async () => {
    const links = await db.select().from(schema.transactionItems);
    expect(links).toHaveLength(2);

    const tags = await db.select().from(schema.tags);
    expect(tags.map((tag) => tag.name).sort()).toEqual(['home', 'trip']);
    expect(await db.select().from(schema.transactionTags)).toHaveLength(2);
  });

  it('closes the file and passes on a failure', async () => {
    source.file = new Database(':memory:');

    const failure = await importBluecoins('EUR', {
      accounts: {},
      types: {},
    }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Error);
    expect(source.closed).toBe(2);
  });
});
