import { describe, expect, it } from 'bun:test';

import {
  fromBase64,
  keyFromPassword,
  newKey,
  newSalt,
  open,
  openText,
  seal,
  sealText,
  toBase64,
  KEY_BYTES,
  NONCE_BYTES,
} from '@/lib/secrets/cipher';

describe('the cipher', () => {
  it('gives back exactly what it was given', () => {
    const key = newKey();

    expect(openText(key, sealText(key, 'sk-abc123'))).toBe('sk-abc123');
  });

  it('refuses a key that is not the one it was sealed with', () => {
    const sealed = sealText(newKey(), 'sk-abc123');

    expect(openText(newKey(), sealed)).toBeNull();
  });

  it('refuses a message that has been tampered with', () => {
    const key = newKey();
    const sealed = fromBase64(sealText(key, 'sk-abc123'));
    const last = sealed.length - 1;
    sealed.set([(sealed[last] ?? 0) ^ 1], last);

    expect(openText(key, toBase64(sealed))).toBeNull();
  });

  it('refuses nonsense rather than throwing', () => {
    expect(openText(newKey(), 'not base64 at all')).toBeNull();
    expect(openText(newKey(), '')).toBeNull();
  });

  it('never writes the same ciphertext twice', () => {
    const key = newKey();

    expect(sealText(key, 'same')).not.toBe(sealText(key, 'same'));
  });

  it('carries a nonce in front of every message', () => {
    expect(fromBase64(sealText(newKey(), 'x')).length).toBeGreaterThan(
      NONCE_BYTES,
    );
  });

  it('survives an empty secret and a long one', () => {
    const key = newKey();
    const long = 'k'.repeat(4096);

    expect(openText(key, sealText(key, ''))).toBe('');
    expect(openText(key, sealText(key, long))).toBe(long);
  });

  it('keeps bytes intact, not only text', () => {
    const key = newKey();
    const bytes = newKey();

    expect(open(key, seal(key, bytes))).toEqual(bytes);
  });
});

describe('a key made from a password', () => {
  const salt = newSalt();

  it('is the right size', () => {
    expect(keyFromPassword('hunter2', salt).length).toBe(KEY_BYTES);
  });

  it('is the same every time for the same password and salt', () => {
    expect(keyFromPassword('hunter2', salt)).toEqual(
      keyFromPassword('hunter2', salt),
    );
  });

  it('differs for another password', () => {
    expect(keyFromPassword('hunter2', salt)).not.toEqual(
      keyFromPassword('hunter3', salt),
    );
  });

  it('differs for the same password under another salt', () => {
    expect(keyFromPassword('hunter2', salt)).not.toEqual(
      keyFromPassword('hunter2', newSalt()),
    );
  });

  it('reads a password the same however it was typed', () => {
    expect(keyFromPassword('café', salt)).toEqual(
      keyFromPassword('café', salt),
    );
  });
});
