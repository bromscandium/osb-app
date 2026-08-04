import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';
import { DevSettings } from 'react-native';

import { DATABASE_NAME, sqlite } from '@/lib/db/client';

const STAGED = `restore-${DATABASE_NAME}`;
const PREVIOUS = `previous-${DATABASE_NAME}`;

const REQUIRED_TABLES = ['accounts', 'transactions', 'categories'];

const sqliteDirectory = (): Directory => {
  const directory = new Directory(Paths.join(Paths.document, 'SQLite'));
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

const databaseFiles = (directory: Directory, name: string): File[] =>
  ['', '-wal', '-shm'].map((suffix) => new File(directory, `${name}${suffix}`));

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

const step = async <T>(name: string, run: () => T | Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw new Error(`[${name}] ${cause}`);
  }
};

export const restoreBackup = async (uri: string): Promise<void> => {
  const directory = await step('open', sqliteDirectory);

  await step('clear staged', () => {
    for (const file of databaseFiles(directory, STAGED)) {
      if (file.exists) file.delete();
    }
  });

  await step('copy', () => new File(uri).copy(new File(directory, STAGED)));
  await step('verify', assertLooksLikeOsb);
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
