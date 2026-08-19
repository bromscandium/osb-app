export { sealWithPassword, openWithPassword } from '@/lib/secrets/sealed';

export const SEALED_EXTENSION = '.enc';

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
