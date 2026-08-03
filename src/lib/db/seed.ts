import { sql } from 'drizzle-orm';

import { db } from './client';
import { accountTypes, categories, currencies, settings } from './schema';

const SEED_KEY = 'seed.version';
const SEED_VERSION = '1';

const DEFAULT_CURRENCIES = [
  { code: 'UAH', name: 'Ukrainian hryvnia', decimals: 2, rateToBase: 1 },
  { code: 'EUR', name: 'Euro', decimals: 2, rateToBase: 1 },
  { code: 'USD', name: 'US dollar', decimals: 2, rateToBase: 1 },
  { code: 'CZK', name: 'Czech koruna', decimals: 2, rateToBase: 1 },
  { code: 'PLN', name: 'Polish złoty', decimals: 2, rateToBase: 1 },
  { code: 'GBP', name: 'Pound sterling', decimals: 2, rateToBase: 1 },
];

const DEFAULT_ACCOUNT_TYPES = [
  { name: 'Cash', group: 'asset' as const, icon: 'Wallet', sortOrder: 0 },
  { name: 'Bank', group: 'asset' as const, icon: 'Landmark', sortOrder: 1 },
  { name: 'Savings', group: 'asset' as const, icon: 'PiggyBank', sortOrder: 2 },
  {
    name: 'Investments',
    group: 'asset' as const,
    icon: 'TrendingUp',
    sortOrder: 3,
  },
  {
    name: 'Cryptocurrency',
    group: 'asset' as const,
    icon: 'Bitcoin',
    sortOrder: 4,
  },
  {
    name: 'Receivables',
    group: 'asset' as const,
    icon: 'HandCoins',
    sortOrder: 5,
  },
  {
    name: 'Credit card',
    group: 'liability' as const,
    icon: 'CreditCard',
    sortOrder: 6,
  },
  {
    name: 'Loans',
    group: 'liability' as const,
    icon: 'Banknote',
    sortOrder: 7,
  },
  {
    name: 'Payables',
    group: 'liability' as const,
    icon: 'ReceiptText',
    sortOrder: 8,
  },
];

const DEFAULT_CATEGORIES: {
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  children: string[];
}[] = [
  {
    name: 'Food & drink',
    kind: 'expense',
    icon: 'UtensilsCrossed',
    children: ['Groceries', 'Restaurants', 'Coffee', 'Delivery'],
  },
  {
    name: 'Transport',
    kind: 'expense',
    icon: 'Bus',
    children: ['Public transport', 'Taxi', 'Fuel', 'Parking'],
  },
  {
    name: 'Housing',
    kind: 'expense',
    icon: 'House',
    children: ['Rent', 'Utilities', 'Internet', 'Maintenance'],
  },
  {
    name: 'Shopping',
    kind: 'expense',
    icon: 'ShoppingBag',
    children: ['Clothing', 'Electronics', 'Household'],
  },
  {
    name: 'Health',
    kind: 'expense',
    icon: 'HeartPulse',
    children: ['Pharmacy', 'Doctor', 'Fitness'],
  },
  {
    name: 'Entertainment',
    kind: 'expense',
    icon: 'Clapperboard',
    children: ['Subscriptions', 'Events', 'Travel'],
  },
  {
    name: 'Income',
    kind: 'income',
    icon: 'Wallet',
    children: ['Salary', 'Freelance', 'Refunds', 'Gifts'],
  },
];

export const seedIfEmpty = async (): Promise<void> => {
  const existing = await db
    .select()
    .from(settings)
    .where(sql`${settings.key} = ${SEED_KEY}`)
    .limit(1);

  if (existing.length > 0) return;

  await db.insert(currencies).values(DEFAULT_CURRENCIES).onConflictDoNothing();
  await db.insert(accountTypes).values(DEFAULT_ACCOUNT_TYPES);

  for (const [index, group] of DEFAULT_CATEGORIES.entries()) {
    const parentId = crypto.randomUUID();

    await db.insert(categories).values({
      id: parentId,
      name: group.name,
      kind: group.kind,
      icon: group.icon,
      sortOrder: index,
    });

    await db.insert(categories).values(
      group.children.map((name, childIndex) => ({
        name,
        kind: group.kind,
        icon: group.icon,
        parentId,
        sortOrder: childIndex,
      })),
    );
  }

  await db.insert(settings).values({ key: SEED_KEY, value: SEED_VERSION });
};
