import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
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
} from './cipher';
import { dropSecret, putSecret, readSecret } from './store';
import { expiryFrom, isOpen, DEFAULT_WINDOW } from './window';

const KEYS = {
  salt: 'vault.salt',
  wrapped: 'vault.wrappedKey',
  cached: 'vault.cachedKey',
  expiresAt: 'vault.expiresAt',
  days: 'vault.days',
} as const;

let session: Uint8Array | null = null;

export const vaultExists = async (): Promise<boolean> =>
  (await readSecret(KEYS.wrapped)) !== null;

export const vaultWindow = async (): Promise<number> => {
  const stored = await readSecret(KEYS.days);
  const days = Number(stored);

  return Number.isFinite(days) && days > 0 ? days : DEFAULT_WINDOW;
};

const cachedKey = async (): Promise<Uint8Array | null> => {
  if (session) return session;

  const expiresAt = await readSecret(KEYS.expiresAt);
  if (!isOpen(expiresAt, new Date())) {
    await dropSecret(KEYS.cached);
    return null;
  }

  const stored = await readSecret(KEYS.cached);
  if (!stored) return null;

  session = fromBase64(stored);

  return session;
};

export const vaultKey = (): Promise<Uint8Array | null> => cachedKey();

export const vaultExpiresAt = (): Promise<string | null> =>
  readSecret(KEYS.expiresAt);

export const vaultOpen = async (): Promise<boolean> =>
  (await cachedKey()) !== null;

const hold = async (key: Uint8Array, days: number): Promise<void> => {
  session = key;

  await putSecret(KEYS.cached, toBase64(key));
  await putSecret(KEYS.expiresAt, expiryFrom(new Date(), days));
  await putSecret(KEYS.days, String(days));
};

export const lockVault = async (): Promise<void> => {
  session = null;

  await dropSecret(KEYS.cached);
  await dropSecret(KEYS.expiresAt);
};

export const unlockVault = async (password: string): Promise<boolean> => {
  const [saltText, wrapped] = await Promise.all([
    readSecret(KEYS.salt),
    readSecret(KEYS.wrapped),
  ]);

  if (!saltText || !wrapped) return false;

  const key = open(keyFromPassword(password, fromBase64(saltText)), wrapped);
  if (!key) return false;

  await hold(key, await vaultWindow());

  return true;
};

export const createVault = async (
  password: string,
  days: number = DEFAULT_WINDOW,
): Promise<void> => {
  const salt = newSalt();
  const key = newKey();

  await putSecret(KEYS.salt, toBase64(salt));
  await putSecret(KEYS.wrapped, seal(keyFromPassword(password, salt), key));
  await hold(key, days);
};

export const rewrapVault = async (password: string): Promise<boolean> => {
  const key = await cachedKey();
  if (!key) return false;

  const salt = newSalt();

  await putSecret(KEYS.salt, toBase64(salt));
  await putSecret(KEYS.wrapped, seal(keyFromPassword(password, salt), key));

  return true;
};

/**
 * Destroying is deliberately easier than reading. A person who fears their
 * phone is gone should not have to remember a password to burn what is on it.
 */
export const wipeKeys = async (): Promise<void> => {
  session = null;

  await Promise.all([
    ...KEY_SLOTS.map((slot) => dropSecret(slot.id)),
    ...Object.values(KEYS).map((key) => dropSecret(key)),
  ]);
};

export const sealForVault = async (value: string): Promise<string | null> => {
  const key = await cachedKey();

  return key ? sealText(key, value) : null;
};

export const openFromVault = async (packed: string): Promise<string | null> => {
  const key = await cachedKey();

  return key ? openText(key, packed) : null;
};
