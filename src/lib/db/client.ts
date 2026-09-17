import { open, type DB } from '@op-engineering/op-sqlite';
import { drizzle, type OPSQLiteDatabase } from 'drizzle-orm/op-sqlite';

import { DATABASE_DIRECTORY } from '@/features/data/domain/staging';
import { announceChange } from './changes';
import { pathFromUri } from './location';
import * as schema from './schema';

export const DATABASE_NAME = 'osb.db';

export type Ledger = OPSQLiteDatabase<typeof schema>;

let handle: DB | null = null;
let ledger: Ledger | null = null;

export const openLedger = (encryptionKey?: string): void => {
  if (ledger) return;

  handle = open({
    name: DATABASE_NAME,
    location: pathFromUri(DATABASE_DIRECTORY),
    ...(encryptionKey ? { encryptionKey } : {}),
  });

  handle.executeSync('PRAGMA foreign_keys = OFF;');
  handle.updateHook(({ table }) => announceChange(table));

  ledger = drizzle(handle, { schema });
};

export const armLedger = (): void => {
  handle?.executeSync('PRAGMA foreign_keys = ON;');
};

export const closeLedger = (): void => {
  handle?.close();

  handle = null;
  ledger = null;
};

const opened = (): Ledger => {
  if (!ledger) throw new Error('the ledger was read before it was opened');

  return ledger;
};

export const ledgerHandle = (): DB => {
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
