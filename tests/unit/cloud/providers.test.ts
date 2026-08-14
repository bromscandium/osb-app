import { describe, expect, it } from 'bun:test';

import {
  readListing as readDropbox,
  remotePath,
} from '@/lib/cloud/dropbox-files';
import { basicAuth, joinUrl, readListing as readWebdav } from '@/lib/cloud/dav';

describe('joinUrl', () => {
  it('joins without doubling or dropping a slash', () => {
    expect(joinUrl('https://box.example/dav', 'OSB')).toBe(
      'https://box.example/dav/OSB',
    );
    expect(joinUrl('https://box.example/dav/', 'OSB')).toBe(
      'https://box.example/dav/OSB',
    );
  });

  it('escapes a name that would otherwise break the path', () => {
    expect(joinUrl('https://box.example', 'a b/c')).toBe(
      'https://box.example/a%20b%2Fc',
    );
  });

  it('ignores an empty part', () => {
    expect(joinUrl('https://box.example', '', 'OSB')).toBe(
      'https://box.example/OSB',
    );
  });
});

describe('basicAuth', () => {
  it('encodes the pair the way the header expects', () => {
    expect(basicAuth('aladdin', 'opensesame')).toBe(
      'Basic YWxhZGRpbjpvcGVuc2VzYW1l',
    );
  });

  it('survives a password that is not ASCII', () => {
    expect(basicAuth('user', 'пароль')).toStartWith('Basic ');
  });
});

describe('webdav listing', () => {
  const xml = `<?xml version="1.0"?>
    <d:multistatus xmlns:d="DAV:">
      <d:response>
        <d:href>/dav/OSB/</d:href>
        <d:propstat><d:prop><d:getlastmodified>Thu, 14 Aug 2026 09:00:00 GMT</d:getlastmodified></d:prop></d:propstat>
      </d:response>
      <d:response>
        <d:href>/dav/OSB/osb-2026-08-14.zip</d:href>
        <d:propstat><d:prop>
          <d:getcontentlength>2048</d:getcontentlength>
          <d:getlastmodified>Thu, 14 Aug 2026 09:05:00 GMT</d:getlastmodified>
        </d:prop></d:propstat>
      </d:response>
    </d:multistatus>`;

  it('names each file it finds', () => {
    const files = readWebdav(xml, 'https://box.example/dav/OSB');

    expect(files.map((file) => file.name)).toContain('osb-2026-08-14.zip');
  });

  it('reads the size when the server gives one', () => {
    const found = readWebdav(xml, 'https://box.example/dav/OSB').find(
      (file) => file.name === 'osb-2026-08-14.zip',
    );

    expect(found?.size).toBe(2048);
  });

  it('leaves the folder itself out of its own listing', () => {
    expect(
      readWebdav(xml, 'https://box.example/dav/OSB').map((file) => file.name),
    ).toEqual(['osb-2026-08-14.zip']);
  });

  it('reads the moment the server last changed it', () => {
    expect(readWebdav(xml, 'https://box.example/dav/OSB')[0]?.changedAt).toBe(
      '2026-08-14T09:05:00.000Z',
    );
  });

  it('says nothing about a body that is not a listing', () => {
    expect(readWebdav('', 'https://box.example/dav/OSB')).toEqual([]);
    expect(readWebdav('<html>no</html>', 'https://box.example')).toEqual([]);
  });
});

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
