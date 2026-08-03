import { openOsbDatabase } from './lib/open-db';
import {
  accountTypes,
  accounts,
  categories,
  currencies,
} from '../src/lib/db/schema';
import { toMicros } from '../src/lib/money';

const OUTPUT = process.argv[2] ?? 'scripts/data/osb.db';

const CURRENCIES = [
  { code: 'UAH', name: 'Ukrainian hryvnia' },
  { code: 'EUR', name: 'Euro' },
  { code: 'USD', name: 'US dollar' },
  { code: 'CZK', name: 'Czech koruna' },
  { code: 'PLN', name: 'Polish złoty' },
  { code: 'GBP', name: 'Pound sterling' },
];

const ACCOUNT_TYPES = [
  { name: 'Cash', group: 'asset', icon: 'Wallet' },
  { name: 'Bank', group: 'asset', icon: 'Landmark' },
  { name: 'Savings', group: 'asset', icon: 'PiggyBank' },
  { name: 'Investments', group: 'asset', icon: 'TrendingUp' },
  { name: 'Cryptocurrency', group: 'asset', icon: 'Bitcoin' },
  { name: 'Receivables', group: 'asset', icon: 'HandCoins' },
  { name: 'Credit card', group: 'liability', icon: 'CreditCard' },
  { name: 'Loans', group: 'liability', icon: 'Banknote' },
  { name: 'Payables', group: 'liability', icon: 'ReceiptText' },
] as const;

const CATEGORIES: {
  name: string;
  kind: 'expense' | 'income';
  children: string[];
}[] = [
  {
    name: 'Food & drink',
    kind: 'expense',
    children: ['Groceries', 'Restaurants', 'Coffee', 'Delivery'],
  },
  {
    name: 'Transport',
    kind: 'expense',
    children: ['Public transport', 'Taxi', 'Fuel', 'Parking'],
  },
  {
    name: 'Housing',
    kind: 'expense',
    children: ['Rent', 'Utilities', 'Internet', 'Maintenance'],
  },
  {
    name: 'Shopping',
    kind: 'expense',
    children: ['Clothing', 'Electronics', 'Household'],
  },
  {
    name: 'Health',
    kind: 'expense',
    children: ['Pharmacy', 'Doctor', 'Fitness'],
  },
  {
    name: 'Entertainment',
    kind: 'expense',
    children: ['Subscriptions', 'Events', 'Travel'],
  },
  {
    name: 'Income',
    kind: 'income',
    children: ['Salary', 'Freelance', 'Refunds', 'Gifts'],
  },
];

const DEMO_ACCOUNTS = [
  { name: 'Cash', type: 'Cash', currency: 'UAH', opening: 1500 },
  { name: 'Mono black', type: 'Bank', currency: 'UAH', opening: 12500 },
  { name: 'Revolut', type: 'Bank', currency: 'EUR', opening: 420 },
];

const seed = async () => {
  const { db, sqlite } = openOsbDatabase(OUTPUT);

  await db.insert(currencies).values(CURRENCIES).onConflictDoNothing();

  const typeIds = new Map<string, string>();
  for (const [index, type] of ACCOUNT_TYPES.entries()) {
    const id = crypto.randomUUID();
    typeIds.set(type.name, id);
    await db
      .insert(accountTypes)
      .values({
        id,
        name: type.name,
        group: type.group,
        icon: type.icon,
        sortOrder: index,
      });
  }

  for (const [index, group] of CATEGORIES.entries()) {
    const parentId = crypto.randomUUID();
    await db
      .insert(categories)
      .values({
        id: parentId,
        name: group.name,
        kind: group.kind,
        sortOrder: index,
      });

    await db.insert(categories).values(
      group.children.map((name, childIndex) => ({
        name,
        kind: group.kind,
        parentId,
        sortOrder: childIndex,
      })),
    );
  }

  for (const [index, account] of DEMO_ACCOUNTS.entries()) {
    const typeId = typeIds.get(account.type);
    if (!typeId) continue;

    await db.insert(accounts).values({
      name: account.name,
      typeId,
      currency: account.currency,
      openingBalance: toMicros(account.opening),
      sortOrder: index,
    });
  }

  sqlite.close();

  console.log(`Seeded ${OUTPUT}`);
  console.log(
    `  ${CURRENCIES.length} currencies, ${ACCOUNT_TYPES.length} account types, ` +
      `${CATEGORIES.reduce((n, c) => n + c.children.length + 1, 0)} categories, ` +
      `${DEMO_ACCOUNTS.length} accounts`,
  );
};

await seed();
