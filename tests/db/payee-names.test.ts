import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { createTestDb } from './helpers';

const named = (id: string, name: string) => ({ id, name });

describe('two payees that read the same', () => {
  it('can both be stored today, which is why the check must be in the code', async () => {
    const { sqlite, db } = createTestDb();

    await db.insert(schema.payees).values(named('a', 'Acme'));
    await db.insert(schema.payees).values(named('b', 'acme'));

    const counted = sqlite
      .query('select count(*) as total from payees')
      .get() as { total: number };

    expect(counted.total).toBe(2);
  });

  it('is still refused when the spelling matches exactly', async () => {
    const { db } = createTestDb();

    await db.insert(schema.payees).values(named('a', 'Acme'));

    let refused = false;

    try {
      await db.insert(schema.payees).values(named('b', 'Acme'));
    } catch {
      refused = true;
    }

    expect(refused).toBe(true);
  });

  it('finds the existing one whatever case is typed', async () => {
    const { sqlite, db } = createTestDb();

    await db.insert(schema.payees).values(named('a', 'Acme'));

    const found = sqlite
      .query('select id from payees where lower(name) = lower(?) limit 1')
      .get('  ACME  '.trim()) as { id: string } | null;

    expect(found?.id).toBe('a');
  });
});
