import { describe, expect, it } from 'bun:test';

import { keyFromPassword, seal, toBase64 } from '@/lib/secrets/cipher';
import { openWithPassword, sealWithPassword } from '@/lib/secrets/sealed';

const key = new Uint8Array(32).fill(9);

describe('a key wrapped the way the vault wrapped it before there was a header', () => {
  const salt = new Uint8Array(16).fill(3);

  it('opens when the salt is handed in from beside the file', () => {
    const wrapped = seal(keyFromPassword('passphrase', salt), key);

    expect(openWithPassword(wrapped, 'passphrase', { salt })).toEqual(key);
  });

  it('refuses the wrong password rather than returning rubbish', () => {
    const wrapped = seal(keyFromPassword('passphrase', salt), key);

    expect(openWithPassword(wrapped, 'other', { salt })).toBeNull();
  });

  it('prefers the header when one is present, salt beside it or not', () => {
    const wrapped = sealWithPassword(key, 'passphrase');

    expect(openWithPassword(wrapped, 'passphrase', { salt })).toEqual(key);
    expect(openWithPassword(wrapped, 'passphrase')).toEqual(key);
  });

  it('does not mistake a headerless blob for a salt-first one', () => {
    const wrapped = seal(keyFromPassword('passphrase', salt), key);

    expect(openWithPassword(wrapped, 'passphrase')).toBeNull();
  });
});

describe('a wrapped key that carries its own header', () => {
  it('records the cost it was written at, so it can be raised later', () => {
    const weak = sealWithPassword(key, 'passphrase', { N: 2 ** 8, r: 8, p: 1 });

    expect(openWithPassword(weak, 'passphrase')).toEqual(key);
  });

  it('refuses a truncated blob without throwing', () => {
    const wrapped = sealWithPassword(key, 'passphrase');

    expect(openWithPassword(wrapped.slice(0, 12), 'passphrase')).toBeNull();
    expect(openWithPassword(toBase64(new Uint8Array(4)), 'p')).toBeNull();
  });
});
