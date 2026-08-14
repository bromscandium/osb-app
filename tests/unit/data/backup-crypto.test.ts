import { describe, expect, it } from 'bun:test';

import {
  isSealedName,
  openWithPassword,
  plainName,
  sealedName,
  sealWithPassword,
  validatePassphrase,
} from '@/features/data/domain/backup-crypto';
import {
  fromBase64,
  keyFromPassword,
  seal,
  toBase64,
} from '@/lib/secrets/cipher';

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

describe('validatePassphrase', () => {
  it('refuses anything shorter than the minimum', () => {
    expect(validatePassphrase('short12')).toBe('tooShort');
    expect(validatePassphrase('longenough')).toBeNull();
  });

  it('asks the two to agree when a confirmation is given', () => {
    expect(validatePassphrase('longenough', 'longenough')).toBeNull();
    expect(validatePassphrase('longenough', 'longenougi')).toBe('mismatch');
  });

  it('answers on length first, so a match of two short ones is still short', () => {
    expect(validatePassphrase('abc', 'abc')).toBe('tooShort');
  });
});

describe('the sealed file', () => {
  const bytes = new Uint8Array([1, 2, 3, 4, 5]);

  it('names itself so its parameters can change later', () => {
    const header = fromBase64(sealWithPassword(bytes, 'passphrase'));

    expect([...header.slice(0, 3)]).toEqual([0x4f, 0x53, 0x42]);
    expect(header[3]).toBe(1);
    expect(header[4]).toBe(15);
  });

  it('opens what was sealed with weaker parameters', () => {
    const sealed = sealWithPassword(bytes, 'passphrase', {
      N: 2 ** 8,
      r: 8,
      p: 1,
    });

    expect(openWithPassword(sealed, 'passphrase')).toEqual(bytes);
    expect(openWithPassword(sealed, 'wrong one')).toBeNull();
  });

  it('still opens a file written before there was a header', () => {
    const salt = new Uint8Array(16).fill(7);
    const key = keyFromPassword('passphrase', salt);
    const body = fromBase64(seal(key, bytes));

    const legacy = new Uint8Array(salt.length + body.length);
    legacy.set(salt);
    legacy.set(body, salt.length);

    expect(openWithPassword(toBase64(legacy), 'passphrase')).toEqual(bytes);
  });
});
