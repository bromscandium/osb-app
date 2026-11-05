import { describe, expect, it } from 'bun:test';

import { erasableTables } from '@/lib/db/tables';

describe('erasableTables', () => {
  const tables = erasableTables();

  it('names every table the app stores data in', () => {
    for (const table of [
      'accounts',
      'account_types',
      'attachments',
      'budgets',
      'categories',
      'connections',
      'currencies',
      'items',
      'transaction_items',
      'recurrences',
      'settings',
      'tags',
      'transactions',
    ]) {
      expect(tables).toContain(table);
    }
  });

  it('names each table once', () => {
    expect(new Set(tables).size).toBe(tables.length);
  });

  it('leaves the migration journal alone', () => {
    for (const table of tables) {
      expect(table.startsWith('__')).toBe(false);
      expect(table.startsWith('sqlite_')).toBe(false);
    }
  });
});
