import { open, type DB } from '@op-engineering/op-sqlite';
import { drizzle, type OPSQLiteDatabase } from 'drizzle-orm/op-sqlite';

import { DATABASE_DIRECTORY } from '@/features/data/domain/staging';
import { announceChange, asOneChange } from './changes';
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

  handle.executeSync('PRAGMA journal_mode = WAL;');
  handle.executeSync('PRAGMA synchronous = NORMAL;');
  handle.executeSync('PRAGMA busy_timeout = 5000;');
  handle.executeSync('PRAGMA foreign_keys = OFF;');
  handle.updateHook(({ table }) => announceChange(table));

  ledger = drizzle(handle, { schema });
};

export const armLedger = (): void => {
  handle?.executeSync('PRAGMA foreign_keys = ON;');
  void handle?.execute('PRAGMA optimize;').catch(() => undefined);
};

let commits: Promise<unknown> = Promise.resolve();

export const snapshotLedger = (targetUri: string): Promise<void> => {
  const turn = commits.then(async () => {
    const target = pathFromUri(targetUri).replaceAll("'", "''");

    await ledgerHandle().execute(`VACUUM INTO '${target}';`);
  });

  commits = turn.catch(() => undefined);

  return turn;
};

export const inOneCommit = <T>(work: () => Promise<T>): Promise<T> => {
  const turn = commits.then(() =>
    asOneChange(async () => {
      const own = ledgerHandle();

      await own.execute('BEGIN IMMEDIATE;');

      try {
        const result = await work();
        await own.execute('COMMIT;');

        return result;
      } catch (failure) {
        await own.execute('ROLLBACK;');
        throw failure;
      }
    }),
  );

  commits = turn.catch(() => undefined);

  return turn;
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
