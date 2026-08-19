import { describe, expect, it } from 'bun:test';

import {
  readListing as readDropbox,
  remotePath,
} from '@/lib/cloud/dropbox-files';

describe('dropbox listing', () => {
  const payload = {
    entries: [
      {
        '.tag': 'file',
        name: 'osb-2026-08-14.zip',
        path_lower: '/osb/osb-2026-08-14.zip',
        size: 2048,
        server_modified: '2026-08-14T09:05:00Z',
      },
      { '.tag': 'folder', name: 'inner', path_lower: '/osb/inner' },
    ],
  };

  it('keeps the files and drops the folders', () => {
    const files = readDropbox(payload);

    expect(files).toHaveLength(1);
    expect(files[0]?.name).toBe('osb-2026-08-14.zip');
    expect(files[0]?.size).toBe(2048);
  });

  it('says nothing about a payload that is not one', () => {
    expect(readDropbox(null)).toEqual([]);
    expect(readDropbox({ entries: 'no' })).toEqual([]);
  });

  it('keeps every copy in one folder of its own', () => {
    expect(remotePath('osb-2026-08-14.zip')).toBe('/OSB/osb-2026-08-14.zip');
  });
});
