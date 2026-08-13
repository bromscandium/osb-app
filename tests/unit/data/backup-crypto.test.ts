import { describe, expect, it } from 'bun:test';

import {
  isSealedName,
  openWithPassword,
  plainName,
  sealedName,
  sealWithPassword,
} from '@/features/data/domain/backup-crypto';

const bytes = new Uint8Array([1, 2, 3, 250, 0, 77]);

describe('a backup under a password', () => {
  it('comes back exactly as it went in', () => {
    expect(
      openWithPassword(sealWithPassword(bytes, 'hunter2'), 'hunter2'),
    ).toEqual(bytes);
  });

  it('refuses the wrong password rather than returning rubbish', () => {
    expect(
      openWithPassword(sealWithPassword(bytes, 'hunter2'), 'hunter3'),
    ).toBeNull();
  });

  it('carries its own salt, so any install can open it', () => {
    const first = sealWithPassword(bytes, 'hunter2');
    const second = sealWithPassword(bytes, 'hunter2');

    expect(first).not.toBe(second);
    expect(openWithPassword(second, 'hunter2')).toEqual(bytes);
  });

  it('refuses nonsense without throwing', () => {
    expect(openWithPassword('not base64', 'hunter2')).toBeNull();
    expect(openWithPassword('', 'hunter2')).toBeNull();
  });

  it('survives an empty payload and a large one', () => {
    const big = new Uint8Array(200_000).fill(7);

    expect(
      openWithPassword(sealWithPassword(new Uint8Array(), 'p'), 'p'),
    ).toEqual(new Uint8Array());
    expect(openWithPassword(sealWithPassword(big, 'p'), 'p')).toEqual(big);
  });

  it('names a sealed file so it can be told apart', () => {
    expect(sealedName('ledger.osb')).toBe('ledger.osb.enc');
    expect(isSealedName('ledger.osb.enc')).toBe(true);
    expect(isSealedName('ledger.osb')).toBe(false);
    expect(plainName('ledger.osb.enc')).toBe('ledger.osb');
    expect(plainName('ledger.osb')).toBe('ledger.osb');
  });
});

describe('a backup larger than one chunk of base64', () => {
  const megabytes = (count: number): Uint8Array => {
    const bytes = new Uint8Array(count * 1024 * 1024);

    for (let index = 0; index < bytes.length; index += 977) {
      bytes[index] = index % 251;
    }

    return bytes;
  };

  it('survives a round trip at four megabytes', () => {
    const bytes = megabytes(4);
    const opened = openWithPassword(
      sealWithPassword(bytes, 'hunter2'),
      'hunter2',
    );

    expect(opened?.length).toBe(bytes.length);
    expect(opened?.[977]).toBe(bytes[977]);
    expect(opened?.[bytes.length - 1]).toBe(bytes[bytes.length - 1]);
  });
});
