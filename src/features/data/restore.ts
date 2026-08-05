import { getTableName, isTable, type Table } from 'drizzle-orm';
import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';
import { DevSettings } from 'react-native';

import { writeMetalsKey } from '@/features/rates/metals';
import { clearAttempts, clearSecret } from '@/features/security/lock';
import { DATABASE_NAME, sqlite } from '@/lib/db/client';
import { ensureLookupData } from '@/lib/db/defaults';
import * as schema from '@/lib/db/schema';
import { DATABASE_DIRECTORY, sqliteDirectory, stageFile } from './staging';

const STAGED = `restore-${DATABASE_NAME}`;
const PREVIOUS = `previous-${DATABASE_NAME}`;

const REQUIRED_TABLES = ['accounts', 'transactions', 'categories'];

const databaseFiles = (directory: Directory, name: string): File[] =>
  ['', '-wal', '-shm'].map((suffix) => new File(directory, `${name}${suffix}`));

const assertLooksLikeOsb = (staged: File) => {
  const candidate = openDatabaseSync(STAGED, {}, DATABASE_DIRECTORY);

  const present = candidate
    .getAllSync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    )
    .map((row) => row.name);

  console.log(
    '[restore]',
    staged.parentDirectory.uri,
    staged.size,
    present.join(','),
  );

  const missing = REQUIRED_TABLES.filter((table) => {
    try {
      candidate.getAllSync(`SELECT 1 FROM "${table}" LIMIT 1`);
      return false;
    } catch {
      return true;
    }
  });

  candidate.closeSync();

  if (missing.length > 0) {
    throw new Error(`Not an OSB backup: no ${missing.join(', ')}`);
  }
};

const step = async <T>(name: string, run: () => T | Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw new Error(`[${name}] ${cause}`);
  }
};

export const restoreBackup = async (picked: File): Promise<void> => {
  const directory = await step('open', sqliteDirectory);

  await step('clear staged', () => {
    for (const file of databaseFiles(directory, STAGED)) {
      if (file.exists) file.delete();
    }
  });

  const staged = await step('copy', () => stageFile(picked, STAGED));
  await step('verify', () => assertLooksLikeOsb(staged));
  await step('close', () => sqlite.closeSync());

  const previous = new File(directory, PREVIOUS);

  await step('set aside', async () => {
    if (previous.exists) previous.delete();

    const live = new File(directory, DATABASE_NAME);
    if (live.exists) await live.move(previous);
  });

  try {
    await step('install', () =>
      new File(directory, STAGED).move(new File(directory, DATABASE_NAME)),
    );
  } catch (error) {
    if (previous.exists)
      await previous.move(new File(directory, DATABASE_NAME));
    throw error;
  }

  await step('tidy', () => {
    if (previous.exists) previous.delete();

    for (const suffix of ['-wal', '-shm']) {
      const sidecar = new File(directory, `${DATABASE_NAME}${suffix}`);
      if (sidecar.exists) sidecar.delete();
    }
  });
};

export const reloadAfterRestore = (): boolean => {
  if (!__DEV__) return false;

  DevSettings.reload();
  return true;
};

export const erasableTables = (): string[] => {
  const exported: unknown[] = Object.values(schema);

  return exported
    .filter((value): value is Table => isTable(value))
    .map((table) => getTableName(table));
};

export const eraseEverything = async (): Promise<void> => {
  const directory = sqliteDirectory();

  const statements = erasableTables()
    .map((table) => `DELETE FROM "${table}";`)
    .join(' ');

  sqlite.execSync('PRAGMA foreign_keys = OFF;');
  sqlite.execSync(`BEGIN; ${statements} COMMIT;`);
  sqlite.execSync('PRAGMA foreign_keys = ON;');
  sqlite.execSync('VACUUM;');

  for (const name of [STAGED, PREVIOUS]) {
    for (const file of databaseFiles(directory, name)) {
      if (file.exists) file.delete();
    }
  }

  const cache = new Directory(Paths.cache);
  if (cache.exists) {
    for (const entry of cache.list()) {
      if (entry instanceof File && entry.name.startsWith('osb-')) {
        entry.delete();
      }
    }
  }

  await clearSecret();
  await clearAttempts();
  await writeMetalsKey('');
  await ensureLookupData();
};
