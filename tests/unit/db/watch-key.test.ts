import { describe, expect, it } from 'bun:test';

import { watchKey, watchedTables } from '../../../src/lib/db/watch-key';

describe('watchKey', () => {
  it('is equal for equal but distinct arrays', () => {
    expect(watchKey(['transactions', 'accounts'])).toBe(
      watchKey(['transactions', 'accounts']),
    );
  });

  it('ignores order', () => {
    expect(watchKey(['accounts', 'transactions'])).toBe(
      watchKey(['transactions', 'accounts']),
    );
  });

  it('separates different sets', () => {
    expect(watchKey(['accounts'])).not.toBe(watchKey(['accounts', 'payees']));
  });

  it('round-trips through watchedTables', () => {
    const tables = ['transactions', 'transaction_tags', 'payees'];
    const watched = watchedTables(watchKey(tables));

    for (const table of tables) expect(watched.has(table)).toBe(true);
    expect(watched.size).toBe(tables.length);
  });

  it('watches nothing for an empty list', () => {
    expect(watchedTables(watchKey([])).size).toBe(0);
  });
});
