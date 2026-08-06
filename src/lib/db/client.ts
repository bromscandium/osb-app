import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import { DATABASE_DIRECTORY } from '@/features/data/domain/staging';
import * as schema from './schema';

export const DATABASE_NAME = 'osb.db';

export const sqlite = openDatabaseSync(
  DATABASE_NAME,
  { enableChangeListener: true },
  DATABASE_DIRECTORY,
);

sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });

export type Database = typeof db;
