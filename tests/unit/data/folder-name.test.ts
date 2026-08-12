import { describe, expect, it } from 'bun:test';

import { folderName } from '@/features/data/domain/folder-name';

describe('folderName', () => {
  it('names the folder a person picked, not the tree that holds it', () => {
    expect(
      folderName(
        'content://com.android.externalstorage.documents/tree/primary%3ADownload',
      ),
    ).toBe('Download');
  });

  it('reads a nested folder through its encoding', () => {
    expect(
      folderName(
        'content://com.android.externalstorage.documents/tree/primary%3ADocuments%2FOSB',
      ),
    ).toBe('OSB');
  });

  it('says something rather than nothing for a shape it cannot read', () => {
    expect(folderName('Downloads')).toBe('Downloads');
  });

  it('never hands back a bare scheme', () => {
    expect(folderName('file:///')).toBe('file');
  });
});
