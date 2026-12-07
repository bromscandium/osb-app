import { Directory, File, Paths } from 'expo-file-system';
import { migrate } from 'drizzle-orm/op-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';
import { DevSettings } from 'react-native';

import { backupDirectory } from '@/features/data/domain/backups';
import { wipeKeys } from '@/lib/secrets';
import { clearAttempts, clearSecret } from '@/features/security/domain/lock';
import {
  armLedger,
  closeLedger,
  DATABASE_NAME,
  db,
  ledgerHandle,
  openLedger,
} from '@/lib/db/client';
import { ensureLookupData } from '@/lib/db/repositories/defaults';
import { refreshSettingsMirror } from '@/lib/db/repositories/settings';
import { announceChange } from '@/lib/db/changes';
import { erasableTables } from '@/lib/db/tables';
import { DATABASE_DIRECTORY, sqliteDirectory, stageFile } from './staging';
import { forgetOpenedLedger } from './restore-file';
import migrations from '../../../../drizzle/migrations';

const STAGED = `restore-${DATABASE_NAME}`;
const PREVIOUS = `previous-${DATABASE_NAME}`;

const REQUIRED_TABLES = ['accounts', 'transactions', 'categories'];

const databaseFiles = (directory: Directory, name: string): File[] =>
  ['', '-wal', '-shm'].map((suffix) => new File(directory, `${name}${suffix}`));

const assertLooksLikeOsb = () => {
  const candidate = openDatabaseSync(STAGED, {}, DATABASE_DIRECTORY);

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

const moveOne = async (
  source: File,
  target: File | undefined,
): Promise<void> => {
  if (!target) return;
  if (target.exists) target.delete();
  if (source.exists) await source.move(target);
};

const moveFiles = async (
  directory: Directory,
  from: string,
  to: string,
): Promise<void> => {
  const targets = databaseFiles(directory, to);

  for (const [at, source] of databaseFiles(directory, from).entries()) {
    await moveOne(source, targets[at]);
  }
};

const announceTables = (): void => {
  for (const table of erasableTables()) announceChange(table);
};

const dropFiles = (directory: Directory, name: string): void => {
  for (const file of databaseFiles(directory, name)) {
    if (file.exists) file.delete();
  }
};

const bringUp = async (): Promise<void> => {
  await step('reopen', openLedger);
  await step('migrate', () => migrate(db, migrations));
  await step('arm', armLedger);
  await step('mirror', refreshSettingsMirror);
  announceTables();
};

const rollBack = async (directory: Directory): Promise<void> => {
  closeLedger();
  dropFiles(directory, DATABASE_NAME);
  await moveFiles(directory, PREVIOUS, DATABASE_NAME);
  openLedger();
  armLedger();
  announceTables();
};

const install = async (picked: File): Promise<void> => {
  const directory = await step('open', sqliteDirectory);

  await step('clear staged', () => dropFiles(directory, STAGED));
  await step('copy', () => stageFile(picked, STAGED));
  await step('verify', assertLooksLikeOsb);
  await step('close', closeLedger);
  await step('set aside', () => moveFiles(directory, DATABASE_NAME, PREVIOUS));

  try {
    await step('install', () => moveFiles(directory, STAGED, DATABASE_NAME));
    await bringUp();
  } catch (error) {
    await rollBack(directory);
    throw error;
  }

  await step('tidy', () => dropFiles(directory, PREVIOUS));
};

export const restoreBackup = async (picked: File): Promise<void> => {
  try {
    await install(picked);
  } finally {
    forgetOpenedLedger();
  }
};

export const reloadAfterRestore = (): boolean => {
  if (!__DEV__) return false;

  DevSettings.reload();
  return true;
};

const deleteSpareLedgers = (directory: Directory): void => {
  for (const name of [STAGED, PREVIOUS]) {
    for (const file of databaseFiles(directory, name)) {
      if (file.exists) file.delete();
    }
  }
};

const isCachedCopy = (entry: File | Directory): entry is File =>
  entry instanceof File && entry.name.startsWith('osb-');

const deleteCachedCopies = (): void => {
  const cache = new Directory(Paths.cache);
  if (!cache.exists) return;

  for (const entry of cache.list().filter(isCachedCopy)) entry.delete();
};

export const eraseEverything = async (): Promise<void> => {
  const directory = sqliteDirectory();

  await wipeKeys();

  const statements = erasableTables()
    .map((table) => `DELETE FROM "${table}";`)
    .join(' ');

  ledgerHandle().executeSync('PRAGMA foreign_keys = OFF;');
  ledgerHandle().executeSync(`BEGIN; ${statements} COMMIT;`);
  ledgerHandle().executeSync('PRAGMA foreign_keys = ON;');
  ledgerHandle().executeSync('VACUUM;');

  deleteSpareLedgers(directory);
  deleteCachedCopies();

  for (const entry of backupDirectory().list()) entry.delete();

  await clearSecret();
  await clearAttempts();
  await ensureLookupData();
  await refreshSettingsMirror();
};
