import {
  fromBase64,
  keyFromPassword,
  newSalt,
  open,
  seal,
  toBase64,
} from '@/lib/secrets/cipher';

export const SALT_BYTES = 16;
export const SEALED_EXTENSION = '.enc';

export const isSealedName = (name: string): boolean =>
  name.endsWith(SEALED_EXTENSION);

export const sealedName = (name: string): string =>
  `${name}${SEALED_EXTENSION}`;

export const plainName = (name: string): string =>
  isSealedName(name) ? name.slice(0, -SEALED_EXTENSION.length) : name;

export const sealWithPassword = (
  bytes: Uint8Array,
  password: string,
): string => {
  const salt = newSalt();
  const sealed = fromBase64(seal(keyFromPassword(password, salt), bytes));

  const packed = new Uint8Array(salt.length + sealed.length);
  packed.set(salt);
  packed.set(sealed, salt.length);

  return toBase64(packed);
};

export const openWithPassword = (
  packed: string,
  password: string,
): Uint8Array | null => {
  try {
    const bytes = fromBase64(packed);
    if (bytes.length <= SALT_BYTES) return null;

    const key = keyFromPassword(password, bytes.slice(0, SALT_BYTES));

    return open(key, toBase64(bytes.slice(SALT_BYTES)));
  } catch {
    return null;
  }
};
