import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';
import { DevSettings } from 'react-native';

import { DATABASE_NAME, sqlite } from '@/lib/db/client';

const STAGED = `restore-${DATABASE_NAME}`;

const REQUIRED_TABLES = ['accounts', 'transactions', 'categories'];

const sqliteDirectory = (): Directory => {
  const directory = new Directory(Paths.join(Paths.document, 'SQLite'));
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

const databaseFiles = (directory: Directory, name: string): File[] =>
  ['', '-wal', '-shm'].map((suffix) => new File(directory, `${name}${suffix}`));

/**
 * A backup is a plain SQLite file, so anything can hand us one. Before it is
 * allowed to replace the live database it has to prove it is ours: the tables
 * the app cannot run without must be readable.
 */
const assertLooksLikeOsb = () => {
  const candidate = openDatabaseSync(STAGED);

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

/**
 * Replaces the whole database with the contents of a backup.
 *
 * Restoring is a replacement, not a merge — importing the same file twice
 * would otherwise double every row. The write-ahead log and shared-memory
 * sidecars are deleted along with the old file: leaving a stale `-wal` beside
 * a new database is how a restore appears to succeed and then reads back the
 * data it just replaced.
 */
export const restoreBackup = async (uri: string): Promise<void> => {
  const directory = sqliteDirectory();

  for (const file of databaseFiles(directory, STAGED)) {
    if (file.exists) file.delete();
  }

  await new File(uri).copy(new File(directory, STAGED));
  assertLooksLikeOsb();

  // The live handle has to go before the file underneath it does, or SQLite
  // keeps serving the old pages from its own cache.
  sqlite.closeSync();

  for (const file of databaseFiles(directory, DATABASE_NAME)) {
    if (file.exists) file.delete();
  }

  await new File(directory, STAGED).move(new File(directory, DATABASE_NAME));
};

/**
 * The app holds the database open from module scope, so a restore only takes
 * effect once the bundle is re-evaluated. In development that is a reload; a
 * release build has no such hook and asks the user to reopen the app.
 */
export const reloadAfterRestore = (): boolean => {
  if (!__DEV__) return false;

  DevSettings.reload();
  return true;
};
