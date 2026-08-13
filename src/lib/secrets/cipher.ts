import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { scrypt, scryptAsync } from '@noble/hashes/scrypt.js';
import { randomBytes } from '@noble/ciphers/utils.js';

export const KEY_BYTES = 32;
export const NONCE_BYTES = 24;
const SALT_BYTES = 16;

export interface ScryptParams {
  N: number;
  r: number;
  p: number;
}

export const SCRYPT_DEFAULTS: ScryptParams = { N: 2 ** 15, r: 8, p: 1 };

const SCRYPT = { ...SCRYPT_DEFAULTS, dkLen: KEY_BYTES };

const toBytes = (text: string): Uint8Array =>
  Uint8Array.from(text, (character) => character.charCodeAt(0));

const CHUNK = 32_768;

export const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';

  for (let start = 0; start < bytes.length; start += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(start, start + CHUNK));
  }

  return btoa(binary);
};

export const fromBase64 = (text: string): Uint8Array => toBytes(atob(text));

export const newSalt = (): Uint8Array => randomBytes(SALT_BYTES);

export const newKey = (): Uint8Array => randomBytes(KEY_BYTES);

export const keyFromPassword = (
  password: string,
  salt: Uint8Array,
  params: ScryptParams = SCRYPT_DEFAULTS,
): Uint8Array =>
  scrypt(new TextEncoder().encode(password.normalize('NFKC')), salt, {
    ...params,
    dkLen: KEY_BYTES,
  });

export const keyFromPasswordSlowly = (
  password: string,
  salt: Uint8Array,
  onProgress?: (share: number) => void,
): Promise<Uint8Array> =>
  scryptAsync(new TextEncoder().encode(password.normalize('NFKC')), salt, {
    ...SCRYPT,
    asyncTick: 16,
    onProgress,
  });

export const seal = (key: Uint8Array, plain: Uint8Array): string => {
  const nonce = randomBytes(NONCE_BYTES);
  const sealed = xchacha20poly1305(key, nonce).encrypt(plain);

  const packed = new Uint8Array(nonce.length + sealed.length);
  packed.set(nonce);
  packed.set(sealed, nonce.length);

  return toBase64(packed);
};

export const open = (key: Uint8Array, packed: string): Uint8Array | null => {
  try {
    const bytes = fromBase64(packed);
    if (bytes.length <= NONCE_BYTES) return null;

    return xchacha20poly1305(key, bytes.slice(0, NONCE_BYTES)).decrypt(
      bytes.slice(NONCE_BYTES),
    );
  } catch {
    return null;
  }
};

export const sealText = (key: Uint8Array, text: string): string =>
  seal(key, new TextEncoder().encode(text));

export const openText = (key: Uint8Array, packed: string): string | null => {
  const bytes = open(key, packed);

  return bytes === null ? null : new TextDecoder().decode(bytes);
};
