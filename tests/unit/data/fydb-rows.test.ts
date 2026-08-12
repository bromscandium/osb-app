import { describe, expect, it } from 'bun:test';

import { isImportable } from '@/features/data/domain/fydb-rows';

const row = (deletedTransaction: number, status: number) => ({
  deletedTransaction,
  status,
});

describe('isImportable', () => {
  it('takes a live row', () => {
    expect(isImportable(row(6, 0))).toBe(true);
  });

  it('leaves behind what Bluecoins deleted', () => {
    expect(isImportable(row(5, 0))).toBe(false);
  });

  it('leaves behind a voided row, which no balance counts', () => {
    expect(isImportable(row(6, 3))).toBe(false);
  });

  it('keeps the states a balance does count', () => {
    for (const status of [0, 1, 2]) {
      expect(isImportable(row(6, status))).toBe(true);
    }
  });

  it('takes nothing from a row missing its flags', () => {
    expect(isImportable({ deletedTransaction: null, status: null })).toBe(
      false,
    );
  });
});
