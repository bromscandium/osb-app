import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { randomUUID } from 'expo-crypto';

import { dropSecret, putSecret, readSecret, wipeKeys } from '@/lib/secrets';
import {
  keyFromPassword,
  keyFromPasswordSlowly,
  toBase64,
} from '@/lib/secrets/cipher';

import {
  asScreenshotPolicy,
  capturesAllowed,
  clampWipeAfter,
  remainingLockout,
  DEFAULT_WIPE_AFTER,
  type ScreenshotPolicy,
  type SecretKind,
} from './policy';

import { asLockDelay, type LockDelay } from './lock-delay';

export * from './policy';
export * from './lock-delay';

const KEYS = {
  secret: 'security.secretHash',
  salt: 'security.secretSalt',
  kind: 'security.secretKind',
  lockEnabled: 'security.lockEnabled',
  biometrics: 'security.biometricsEnabled',
  widgetLock: 'security.widgetLock',
  wipeOnFailures: 'security.wipeOnFailures',
  wipeAfter: 'security.wipeAfter',
  failures: 'security.failedAttempts',
  lastFailureAt: 'security.lastFailureAt',
  screenshots: 'security.screenshots',
  length: 'security.secretLength',
  lockAfter: 'security.lockAfter',
  widgetPass: 'security.widgetPass',
} as const;

export interface LockSettings {
  lockEnabled: boolean;
  biometricsEnabled: boolean;
  widgetLock: boolean;
  hasSecret: boolean;
  kind: SecretKind | null;
  length: number | null;
  screenshots: ScreenshotPolicy;
  screenshotsAllowed: boolean;
  lockAfter: LockDelay;
}

export interface BiometricSupport {
  available: boolean;
  enrolled: boolean;
}

const readFlag = async (key: string): Promise<boolean> =>
  (await readSecret(key)) === 'true';

const writeFlag = (key: string, value: boolean): Promise<void> =>
  putSecret(key, String(value));

const SLOW = 'scrypt:';

const legacyHash = (secret: string, salt: string): Promise<string> =>
  Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${secret}`,
  );

const hash = (secret: string, salt: string): string =>
  `${SLOW}${toBase64(keyFromPassword(secret, new TextEncoder().encode(salt)))}`;

export type Progress = (share: number) => void;

const hashSlowly = async (
  secret: string,
  salt: string,
  onProgress?: Progress,
): Promise<string> =>
  `${SLOW}${toBase64(
    await keyFromPasswordSlowly(
      secret,
      new TextEncoder().encode(salt),
      onProgress,
    ),
  )}`;

const matches = async (
  candidate: string,
  salt: string,
  stored: string,
  onProgress?: Progress,
): Promise<boolean> =>
  stored.startsWith(SLOW)
    ? (await hashSlowly(candidate, salt, onProgress)) === stored
    : (await legacyHash(candidate, salt)) === stored;

export const secretMatches = async (
  candidate: string,
  onProgress?: Progress,
): Promise<boolean> => {
  const [stored, salt] = await Promise.all([
    readSecret(KEYS.secret),
    readSecret(KEYS.salt),
  ]);

  if (stored === null || salt === null) return false;

  return matches(candidate, salt, stored, onProgress);
};

export const getBiometricSupport = async (): Promise<BiometricSupport> => {
  const [available, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);

  return { available, enrolled };
};

export const getLockSettings = async (): Promise<LockSettings> => {
  const [
    lockEnabled,
    biometricsEnabled,
    widgetLock,
    secret,
    kind,
    shots,
    length,
    lockAfter,
  ] = await Promise.all([
    readFlag(KEYS.lockEnabled),
    readFlag(KEYS.biometrics),
    readFlag(KEYS.widgetLock),
    readSecret(KEYS.secret),
    readSecret(KEYS.kind),
    readSecret(KEYS.screenshots),
    readSecret(KEYS.length),
    readSecret(KEYS.lockAfter),
  ]);

  const screenshots = asScreenshotPolicy(shots);
  const hasSecret = secret !== null;

  return {
    lockEnabled,
    biometricsEnabled,
    widgetLock,
    hasSecret,
    kind: kind === 'pin' || kind === 'password' ? kind : null,
    length: Number.isFinite(Number(length)) && length ? Number(length) : null,
    screenshots,
    screenshotsAllowed: capturesAllowed(screenshots, lockEnabled && hasSecret),
    lockAfter: asLockDelay(lockAfter),
  };
};

export const setSecret = async (
  kind: SecretKind,
  secret: string,
  onProgress?: Progress,
): Promise<void> => {
  const salt = Crypto.randomUUID();
  const hashed = await hashSlowly(secret, salt, onProgress);

  await Promise.all([
    putSecret(KEYS.salt, salt),
    putSecret(KEYS.secret, hashed),
    putSecret(KEYS.kind, kind),
    putSecret(KEYS.length, String(secret.length)),
  ]);

  await writeFlag(KEYS.lockEnabled, true);
  await clearAttempts();
};

export interface AttemptState {
  failures: number;
  lastFailureAt: number | null;
}

export const readAttempts = async (): Promise<AttemptState> => {
  const [failures, lastFailureAt] = await Promise.all([
    readSecret(KEYS.failures),
    readSecret(KEYS.lastFailureAt),
  ]);

  return {
    failures: Number(failures ?? 0),
    lastFailureAt: lastFailureAt === null ? null : Number(lastFailureAt),
  };
};

const writeAttempts = async (state: AttemptState): Promise<void> => {
  await putSecret(KEYS.failures, String(state.failures));
  await putSecret(KEYS.lastFailureAt, String(state.lastFailureAt ?? 0));
};

export const clearAttempts = async (): Promise<void> => {
  await Promise.all([
    dropSecret(KEYS.failures),
    dropSecret(KEYS.lastFailureAt),
  ]);
};

export const rememberSecretLength = async (length: number): Promise<void> => {
  if ((await readSecret(KEYS.length)) === null) {
    await putSecret(KEYS.length, String(length));
  }
};

export const setScreenshots = (policy: ScreenshotPolicy): Promise<void> =>
  putSecret(KEYS.screenshots, policy);

export const verifySecret = async (
  candidate: string,
  onProgress?: Progress,
): Promise<boolean> => {
  const [stored, salt] = await Promise.all([
    readSecret(KEYS.secret),
    readSecret(KEYS.salt),
  ]);

  if (stored === null || salt === null) return false;

  const attempts = await readAttempts();
  if (remainingLockout(attempts.failures, attempts.lastFailureAt, Date.now())) {
    return false;
  }

  const accepted = await matches(candidate, salt, stored, onProgress);

  if (accepted) {
    await clearAttempts();
    if (!stored.startsWith(SLOW)) {
      await putSecret(KEYS.secret, hash(candidate, salt));
    }
  }
  if (!accepted) {
    const failures = attempts.failures + 1;
    await writeAttempts({ failures, lastFailureAt: Date.now() });

    if (failures >= (await getWipeAfter()) && (await getWipeOnFailures())) {
      await wipeKeys();
    }
  }

  return accepted;
};

export const clearSecret = async (): Promise<void> => {
  await Promise.all([
    dropSecret(KEYS.secret),
    dropSecret(KEYS.salt),
    dropSecret(KEYS.kind),
    dropSecret(KEYS.length),
  ]);
  await writeFlag(KEYS.lockEnabled, false);
  await writeFlag(KEYS.biometrics, false);
  await clearAttempts();
};

export const setBiometricsEnabled = (value: boolean): Promise<void> =>
  writeFlag(KEYS.biometrics, value);

export const setWidgetLock = (value: boolean): Promise<void> =>
  writeFlag(KEYS.widgetLock, value);

export const authenticate = async (reason: string): Promise<boolean> => {
  const { available, enrolled } = await getBiometricSupport();
  if (!available || !enrolled) return false;

  const attempts = await readAttempts();
  if (remainingLockout(attempts.failures, attempts.lastFailureAt, Date.now())) {
    return false;
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    disableDeviceFallback: true,
    biometricsSecurityLevel: 'strong',
  });

  return result.success;
};

export const getWipeAfter = async (): Promise<number> => {
  const stored = await readSecret(KEYS.wipeAfter);

  return stored === null ? DEFAULT_WIPE_AFTER : clampWipeAfter(Number(stored));
};

export const setWipeAfter = (value: number): Promise<void> =>
  putSecret(KEYS.wipeAfter, String(clampWipeAfter(value)));

export const getWipeOnFailures = (): Promise<boolean> =>
  readFlag(KEYS.wipeOnFailures);

export const setWipeOnFailures = (value: boolean): Promise<void> =>
  writeFlag(KEYS.wipeOnFailures, value);

export const setLockAfter = (delay: LockDelay): Promise<void> =>
  putSecret(KEYS.lockAfter, String(delay));

export const widgetPass = async (): Promise<string> => {
  const held = await readSecret(KEYS.widgetPass);

  if (held !== null && held.length > 0) return held;

  const minted = randomUUID();
  await putSecret(KEYS.widgetPass, minted);

  return minted;
};

export const readWidgetPass = (): Promise<string | null> =>
  readSecret(KEYS.widgetPass);
