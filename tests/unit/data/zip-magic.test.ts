import { describe, expect, it } from 'bun:test';

import { isZip } from '@/features/data/domain/zip-magic';

describe('telling a photo archive from a ledger', () => {
  it('knows a zip by its first bytes', () => {
    expect(isZip(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]))).toBe(true);
  });

  it('takes a SQLite file for a ledger', () => {
    expect(isZip(new TextEncoder().encode('SQLite format 3\0'))).toBe(false);
  });

  it('takes an empty file for a ledger', () => {
    expect(isZip(new Uint8Array())).toBe(false);
  });
});

describe('a file sharing only part of the signature', () => {
  it('is not a zip', () => {
    expect(isZip(new Uint8Array([0x50, 0x4b, 0x03, 0x00]))).toBe(false);
  });
});
