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

const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const VALUES = new Uint8Array(128).fill(255);
for (let index = 0; index < ALPHABET.length; index += 1) {
  VALUES[ALPHABET.charCodeAt(index)] = index;
}

const BITS = 6;
const BYTE = 8;

export const toBase64 = (bytes: Uint8Array): string => {
  let text = '';

  for (let start = 0; start < bytes.length; start += 3) {
    const one = bytes[start] ?? 0;
    const two = bytes[start + 1] ?? 0;
    const three = bytes[start + 2] ?? 0;
    const left = bytes.length - start;

    text += ALPHABET[one >> 2];
    text += ALPHABET[((one & 3) << 4) | (two >> 4)];
    text += left > 1 ? ALPHABET[((two & 15) << 2) | (three >> 6)] : '=';
    text += left > 2 ? ALPHABET[three & 63] : '=';
  }

  return text;
};

export const fromBase64 = (text: string): Uint8Array => {
  const clean = text.replace(/\s+/g, '').replace(/=+$/, '');
  const bytes = new Uint8Array(Math.floor((clean.length * BITS) / BYTE));

  let held = 0;
  let bits = 0;
  let written = 0;

  for (let index = 0; index < clean.length; index += 1) {
    const value = VALUES[clean.charCodeAt(index)] ?? 255;
    if (value === 255) throw new Error(`not base64 at ${index}`);

    held = (held << BITS) | value;
    bits += BITS;

    if (bits >= BYTE) {
      bits -= BYTE;
      bytes[written] = (held >> bits) & 255;
      written += 1;
    }
  }

  return bytes.subarray(0, written);
};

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
