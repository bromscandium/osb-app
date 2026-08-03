import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';

import * as schema from '../../src/lib/db/schema';

export const MIGRATIONS_FOLDER = './drizzle';

export const openOsbDatabase = (path: string) => {
  const sqlite = new Database(path, { create: true });
  const db = drizzle(sqlite, { schema });

  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  sqlite.run('PRAGMA foreign_keys = ON;');

  return { sqlite, db };
};

export type OsbDatabase = ReturnType<typeof openOsbDatabase>['db'];
