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
