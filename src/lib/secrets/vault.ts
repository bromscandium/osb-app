import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
import { fromBase64, newKey, openText, sealText, toBase64 } from './cipher';
import { openWithPassword, sealWithPassword } from './sealed';
import { dropSecret, putSecret, readSecret } from './store';
import { clampWindow, expiryFrom, isOpen, DEFAULT_WINDOW } from './window';

const KEYS = {
  salt: 'vault.salt',
  wrapped: 'vault.wrappedKey',
  cached: 'vault.cachedKey',
  expiresAt: 'vault.expiresAt',
  days: 'vault.days',
} as const;

let session: Uint8Array | null = null;
let sessionUntil: string | null = null;

export const vaultExists = async (): Promise<boolean> =>
  (await readSecret(KEYS.wrapped)) !== null;

export const vaultWindow = async (): Promise<number> => {
  const stored = await readSecret(KEYS.days);
  const days = Number(stored);

  return Number.isFinite(days) && days > 0 ? clampWindow(days) : DEFAULT_WINDOW;
};

const cachedKey = async (): Promise<Uint8Array | null> => {
  if (session && isOpen(sessionUntil, new Date())) return session;

  session = null;
  sessionUntil = null;

  const expiresAt = await readSecret(KEYS.expiresAt);
  if (!isOpen(expiresAt, new Date())) {
    await dropSecret(KEYS.cached);
    return null;
  }

  const stored = await readSecret(KEYS.cached);
  if (!stored) return null;

  session = fromBase64(stored);
  sessionUntil = expiresAt;

  return session;
};

export const vaultKey = (): Promise<Uint8Array | null> => cachedKey();

export const vaultExpiresAt = (): Promise<string | null> =>
  readSecret(KEYS.expiresAt);

const hold = async (key: Uint8Array, days: number): Promise<void> => {
  const until = expiryFrom(new Date(), days);

  session = key;
  sessionUntil = until;

  await putSecret(KEYS.cached, toBase64(key));
  await putSecret(KEYS.expiresAt, until);
  await putSecret(KEYS.days, String(days));
};

export const lockVault = async (): Promise<void> => {
  session = null;
  sessionUntil = null;

  await dropSecret(KEYS.cached);
  await dropSecret(KEYS.expiresAt);
};

export const unlockVault = async (password: string): Promise<boolean> => {
  const [saltText, wrapped] = await Promise.all([
    readSecret(KEYS.salt),
    readSecret(KEYS.wrapped),
  ]);

  if (!wrapped) return false;

  const legacy = saltText ? { salt: fromBase64(saltText) } : undefined;
  const key = openWithPassword(wrapped, password, legacy);
  if (!key) return false;

  if (legacy) {
    await putSecret(KEYS.wrapped, sealWithPassword(key, password));
    await dropSecret(KEYS.salt);
  }

  await hold(key, await vaultWindow());

  return true;
};

export const createVault = async (
  password: string,
  days: number = DEFAULT_WINDOW,
): Promise<void> => {
  const key = newKey();

  await dropSecret(KEYS.salt);
  await putSecret(KEYS.wrapped, sealWithPassword(key, password));
  await hold(key, days);
};

export const wipeKeys = async (): Promise<void> => {
  session = null;
  sessionUntil = null;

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
