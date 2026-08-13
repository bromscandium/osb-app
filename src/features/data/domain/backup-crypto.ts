import {
  fromBase64,
  keyFromPassword,
  newSalt,
  open,
  seal,
  SCRYPT_DEFAULTS,
  toBase64,
  type ScryptParams,
} from '@/lib/secrets/cipher';

export const SALT_BYTES = 16;
export const SEALED_EXTENSION = '.enc';

const MAGIC = [0x4f, 0x53, 0x42] as const;
const VERSION = 1;
const HEADER_BYTES = MAGIC.length + 4;

export const MIN_PASSPHRASE = 8;

export type PassphraseProblem = 'tooShort' | 'mismatch';

export const validatePassphrase = (
  passphrase: string,
  confirmation?: string,
): PassphraseProblem | null => {
  if (passphrase.length < MIN_PASSPHRASE) return 'tooShort';
  if (confirmation !== undefined && passphrase !== confirmation)
    return 'mismatch';

  return null;
};

export const isSealedName = (name: string): boolean =>
  name.endsWith(SEALED_EXTENSION);

export const sealedName = (name: string): string =>
  `${name}${SEALED_EXTENSION}`;

export const plainName = (name: string): string =>
  isSealedName(name) ? name.slice(0, -SEALED_EXTENSION.length) : name;

const hasHeader = (bytes: Uint8Array): boolean =>
  bytes.length > HEADER_BYTES + SALT_BYTES &&
  MAGIC.every((byte, index) => bytes[index] === byte);

const paramsFrom = (bytes: Uint8Array): ScryptParams => ({
  N: 2 ** Number(bytes[MAGIC.length + 1]),
  r: Number(bytes[MAGIC.length + 2]),
  p: Number(bytes[MAGIC.length + 3]),
});

export const sealWithPassword = (
  bytes: Uint8Array,
  password: string,
  params?: ScryptParams,
): string => {
  const salt = newSalt();
  const used = params ?? SCRYPT_DEFAULTS;
  const sealed = fromBase64(seal(keyFromPassword(password, salt, used), bytes));

  const packed = new Uint8Array(HEADER_BYTES + salt.length + sealed.length);

  packed.set(MAGIC);
  packed[MAGIC.length] = VERSION;
  packed[MAGIC.length + 1] = Math.log2(used.N);
  packed[MAGIC.length + 2] = used.r;
  packed[MAGIC.length + 3] = used.p;
  packed.set(salt, HEADER_BYTES);
  packed.set(sealed, HEADER_BYTES + salt.length);

  return toBase64(packed);
};

export const openWithPassword = (
  packed: string,
  password: string,
): Uint8Array | null => {
  try {
    const bytes = fromBase64(packed);

    if (!hasHeader(bytes)) {
      if (bytes.length <= SALT_BYTES) return null;

      const legacyKey = keyFromPassword(password, bytes.slice(0, SALT_BYTES));

      return open(legacyKey, toBase64(bytes.slice(SALT_BYTES)));
    }

    if (bytes[MAGIC.length] !== VERSION) return null;

    const salt = bytes.slice(HEADER_BYTES, HEADER_BYTES + SALT_BYTES);
    const key = keyFromPassword(password, salt, paramsFrom(bytes));

    return open(key, toBase64(bytes.slice(HEADER_BYTES + SALT_BYTES)));
  } catch {
    return null;
  }
};
