import { describe, expect, it } from 'bun:test';

import { importMessage } from '@/features/data/domain/import-summary';

const counts = (patch = {}) => ({
  transactions: 120,
  accounts: 4,
  categories: 30,
  skipped: 0,
  ...patch,
});

describe('importMessage', () => {
  it('reports what came in', () => {
    const message = importMessage(counts());

    expect(message.key).toBe('data.imported');
    expect(message.values).toEqual({
      transactions: 120,
      accounts: 4,
      categories: 30,
    });
  });

  it('says nothing about skipped rows when none were', () => {
    expect(importMessage(counts()).skippedKey).toBeUndefined();
  });

  it('names the skipped rows when some were', () => {
    const message = importMessage(counts({ skipped: 7 }));

    expect(message.skippedKey).toBe('data.importSkipped');
    expect(message.skipped).toBe(7);
  });

  it('still reports an import that brought nothing', () => {
    const message = importMessage(
      counts({ transactions: 0, accounts: 0, categories: 0 }),
    );

    expect(message.key).toBe('data.imported');
    expect(message.values.transactions).toBe(0);
  });
});
