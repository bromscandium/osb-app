import { describe, expect, it } from 'bun:test';
import { sql } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { createTestDb } from './helpers';

const named = (id: string, name: string) => ({ id, name });

describe('two items that read the same', () => {
  it('can both be stored today, which is why the check must be in the code', async () => {
    const { sqlite, db } = createTestDb();

    await db.insert(schema.items).values(named('a', 'Acme'));
    await db.insert(schema.items).values(named('b', 'acme'));

    const counted = sqlite
      .query('select count(*) as total from items')
      .get() as { total: number };

    expect(counted.total).toBe(2);
  });

  it('is still refused when the spelling matches exactly', async () => {
    const { db } = createTestDb();

    await db.insert(schema.items).values(named('a', 'Acme'));

    let refused = false;

    try {
      await db.insert(schema.items).values(named('b', 'Acme'));
    } catch {
      refused = true;
    }

    expect(refused).toBe(true);
  });

  it('finds the existing one whatever case is typed', async () => {
    const { sqlite, db } = createTestDb();

    await db.insert(schema.items).values(named('a', 'Acme'));

    const found = sqlite
      .query('select id from items where lower(name) = lower(?) limit 1')
      .get('  ACME  '.trim()) as { id: string } | null;

    expect(found?.id).toBe('a');
  });
});

const likeShape = (shape: string) =>
  sql`${schema.items.name} like ${shape} escape '\\'`;

describe('the escape clause the item search builds', () => {
  it('reaches sqlite as a single character', async () => {
    const { db } = createTestDb();

    await db.insert(schema.items).values(named('a', 'Milk'));

    const found = await db
      .select({ id: schema.items.id })
      .from(schema.items)
      .where(likeShape('%milk%'));

    expect(found.map((row) => row.id)).toEqual(['a']);
  });

  it('treats an escaped wildcard as a plain character', async () => {
    const { db } = createTestDb();

    await db.insert(schema.items).values(named('a', '100% juice'));
    await db.insert(schema.items).values(named('b', 'Bread'));

    const found = await db
      .select({ id: schema.items.id })
      .from(schema.items)
      .where(likeShape('%100\\%%'));

    expect(found.map((row) => row.id)).toEqual(['a']);
  });
});
