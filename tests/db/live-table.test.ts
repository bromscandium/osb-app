import { describe, expect, it } from 'bun:test';
import { sql } from 'drizzle-orm';
import { sqliteView } from 'drizzle-orm/sqlite-core';

import * as schema from '@/lib/db/schema';
import { watchedTable } from '@/lib/db/live-table';
import { createTestDb } from './helpers';

const { db } = createTestDb();

describe('watchedTable', () => {
  it('names the table a query reads', () => {
    expect(watchedTable(db.select().from(schema.accounts))).toBe('accounts');
  });

  it('names the view a query reads', () => {
    const named = sqliteView('named_accounts').as((qb) =>
      qb.select().from(schema.accounts),
    );

    expect(watchedTable(db.select().from(named))).toBe('named_accounts');
  });

  it('watches nothing for a subquery, raw SQL or anything else', () => {
    const inner = db.select().from(schema.accounts).as('inner');

    expect(watchedTable(db.select().from(inner))).toBeNull();
    expect(
      watchedTable(db.select({ one: sql<number>`1` }).from(sql`accounts`)),
    ).toBeNull();
    expect(watchedTable({ config: { table: 'accounts' } })).toBeNull();
    expect(watchedTable({})).toBeNull();
  });
});
