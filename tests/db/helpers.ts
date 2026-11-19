import { mock } from 'bun:test';
import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';

import * as schema from '@/lib/db/schema';

export const MIGRATIONS_FOLDER = './drizzle';

export const createTestDb = () => {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });

  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  sqlite.run('PRAGMA foreign_keys = ON;');

  return { sqlite, db };
};

export const seedMinimal = async (
  db: ReturnType<typeof createTestDb>['db'],
) => {
  await db.insert(schema.currencies).values({ code: 'UAH', name: 'Hryvnia' });

  const typeId = crypto.randomUUID();
  await db
    .insert(schema.accountTypes)
    .values({ id: typeId, name: 'Bank', group: 'asset' });

  const accountId = crypto.randomUUID();
  await db.insert(schema.accounts).values({
    id: accountId,
    name: 'Test account',
    typeId,
    currency: 'UAH',
  });

  return { typeId, accountId };
};

export const mockLedger = () => {
  const ledger = createTestDb();
  let commits: Promise<unknown> = Promise.resolve();

  const inOneCommit = <T>(work: () => Promise<T>): Promise<T> => {
    const turn = commits.then(work);
    commits = turn.catch(() => undefined);
    return turn;
  };

  void mock.module('@/lib/db/client', () => ({
    db: ledger.db,
    inOneCommit,
    snapshotLedger: () => Promise.resolve(),
  }));

  return ledger;
};

export const mockSettingsMirror = () => {
  const held = new Map<string, string>();

  void mock.module('react-native-mmkv', () => ({
    createMMKV: () => ({
      getString: (key: string) => held.get(key),
      set: (key: string, value: string) => held.set(key, value),
      clearAll: () => {
        held.clear();
      },
    }),
  }));

  return held;
};

export const mockSecrets = () => {
  const held = new Map<string, string>();

  void mock.module('expo-secure-store', () => ({
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
    getItemAsync: (key: string) => Promise.resolve(held.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      held.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      held.delete(key);
      return Promise.resolve();
    },
  }));

  return held;
};

export const mockNotices = () => {
  void mock.module('@modules/osb-notices', () => ({
    drainNotices: () => Promise.resolve([]),
    learningNotices: () => false,
    learnNotices: () => false,
    noticesAvailable: () => false,
    noticesGranted: () => false,
    noticesWaiting: () => 0,
    openNoticeSettings: () => undefined,
    watchNoticesFrom: () => undefined,
    watchedNoticePackages: () => [],
    installedApps: () => [],
    appIcon: () => Promise.resolve(null),
    launchableApps: () => Promise.resolve([]),
  }));
};
