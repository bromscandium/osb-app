import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { DATABASE_DIRECTORY } from '@/features/data/domain/staging';
import * as schema from './schema';

export const DATABASE_NAME = 'osb.db';

export type Ledger = ExpoSQLiteDatabase<typeof schema>;

let handle: SQLiteDatabase | null = null;
let ledger: Ledger | null = null;

export const openLedger = (): void => {
  if (ledger) return;

  handle = openDatabaseSync(
    DATABASE_NAME,
    { enableChangeListener: true },
    DATABASE_DIRECTORY,
  );

  handle.execSync('PRAGMA foreign_keys = ON;');

  ledger = drizzle(handle, { schema });
};

export const closeLedger = (): void => {
  handle?.closeSync();

  handle = null;
  ledger = null;
};

const opened = (): Ledger => {
  if (!ledger) throw new Error('the ledger was read before it was opened');

  return ledger;
};

export const ledgerHandle = (): SQLiteDatabase => {
  opened();

  if (!handle) throw new Error('the ledger was read before it was opened');

  return handle;
};

export const db = new Proxy({} as Ledger, {
  get: (_, key) => {
    const target = opened();
    const value: unknown = Reflect.get(target, key);

    return typeof value === 'function'
      ? (value as (...args: unknown[]) => unknown).bind(target)
      : value;
  },
  has: (_, key) => Reflect.has(opened(), key),
});
