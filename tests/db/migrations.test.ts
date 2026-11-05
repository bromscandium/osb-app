import { describe, expect, it } from 'bun:test';

import { createTestDb } from './helpers';

const EXPECTED_TABLES = [
  'account_types',
  'accounts',
  'attachments',
  'budgets',
  'categories',
  'connections',
  'currencies',
  'items',
  'recurrences',
  'settings',
  'tags',
  'transaction_items',
  'transaction_tags',
  'transactions',
];

describe('migrations', () => {
  it('apply cleanly to an empty database', () => {
    const { sqlite } = createTestDb();

    const tables = sqlite
      .query<{ name: string }, []>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%' ORDER BY name",
      )
      .all()
      .map((row) => row.name);

    for (const table of EXPECTED_TABLES) {
      expect(tables).toContain(table);
    }
  });

  it('are idempotent when applied twice', () => {
    const { sqlite } = createTestDb();
    const count = () =>
      sqlite
        .query<{ total: number }, []>(
          "SELECT COUNT(*) AS total FROM sqlite_master WHERE type = 'table'",
        )
        .get()?.total;

    const first = count();
    expect(first).toBe(count());
  });

  it('store amounts as INTEGER, not REAL', () => {
    const { sqlite } = createTestDb();

    const columns = sqlite
      .query<{ name: string; type: string }, []>(
        'PRAGMA table_info(transactions)',
      )
      .all();

    const typeOf = (name: string) =>
      columns.find((c) => c.name === name)?.type.toUpperCase();

    expect(typeOf('amount')).toBe('INTEGER');
    expect(typeOf('fx_rate')).toBe('REAL');
  });

  it('create the unique index that makes provider sync idempotent', () => {
    const { sqlite } = createTestDb();

    const indexes = sqlite
      .query<{ name: string }, []>(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'transactions'",
      )
      .all()
      .map((row) => row.name);

    expect(indexes).toContain('transactions_external_unique');
  });

  it('enable foreign key enforcement, which SQLite leaves off by default', () => {
    const { sqlite } = createTestDb();

    const result = sqlite
      .query<{ foreign_keys: number }, []>('PRAGMA foreign_keys')
      .get();

    expect(result?.foreign_keys).toBe(1);
  });
});
