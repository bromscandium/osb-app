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

  it('shows a nested folder with the folders that hold it', () => {
    expect(
      folderName(
        'content://com.android.externalstorage.documents/tree/primary%3ADocuments%2FOSB',
      ),
    ).toBe('Documents/OSB');
  });

  it('says something rather than nothing for a shape it cannot read', () => {
    expect(folderName('Downloads')).toBe('Downloads');
  });

  it('never hands back a bare scheme', () => {
    expect(folderName('file:///')).toBe('file');
  });
});
