import { describe, expect, it } from 'bun:test';

import { pathFromUri } from '@/lib/db/location';

describe('where the ledger file is', () => {
  it('drops the scheme expo-file-system puts on', () => {
    expect(pathFromUri('file:///data/user/0/com.osb/files/SQLite')).toBe(
      '/data/user/0/com.osb/files/SQLite',
    );
  });

  it('leaves a plain path alone', () => {
    expect(pathFromUri('/data/user/0/com.osb/files/SQLite')).toBe(
      '/data/user/0/com.osb/files/SQLite',
    );
  });

  it('drops a trailing slash, which would nest an empty folder', () => {
    expect(pathFromUri('file:///data/user/0/com.osb/files/SQLite/')).toBe(
      '/data/user/0/com.osb/files/SQLite',
    );
  });

  it('reads back a percent-encoded segment', () => {
    expect(pathFromUri('file:///data/My%20Files/SQLite')).toBe(
      '/data/My Files/SQLite',
    );
  });
});
