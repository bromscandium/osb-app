import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

import { remainingLockout, type SecretKind } from './policy';

export * from './policy';

const KEYS = {
  secret: 'security.secretHash',
  salt: 'security.secretSalt',
  kind: 'security.secretKind',
  lockEnabled: 'security.lockEnabled',
  biometrics: 'security.biometricsEnabled',
  widgetLock: 'security.widgetLock',
  failures: 'security.failedAttempts',
  lastFailureAt: 'security.lastFailureAt',
} as const;

export interface LockSettings {
  lockEnabled: boolean;
  biometricsEnabled: boolean;
  widgetLock: boolean;
  hasSecret: boolean;
  kind: SecretKind | null;
}

export interface BiometricSupport {
  available: boolean;
  enrolled: boolean;
}

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const readFlag = async (key: string): Promise<boolean> =>
  (await SecureStore.getItemAsync(key)) === 'true';

const writeFlag = (key: string, value: boolean): Promise<void> =>
  SecureStore.setItemAsync(key, String(value), STORE_OPTIONS);

const hash = (secret: string, salt: string): Promise<string> =>
  Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${secret}`,
  );

export const getBiometricSupport = async (): Promise<BiometricSupport> => {
  const [available, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);

  return { available, enrolled };
};

export const getLockSettings = async (): Promise<LockSettings> => {
  const [lockEnabled, biometricsEnabled, widgetLock, secret, kind] =
    await Promise.all([
      readFlag(KEYS.lockEnabled),
      readFlag(KEYS.biometrics),
      readFlag(KEYS.widgetLock),
      SecureStore.getItemAsync(KEYS.secret),
      SecureStore.getItemAsync(KEYS.kind),
    ]);

  return {
    lockEnabled,
    biometricsEnabled,
    widgetLock,
    hasSecret: secret !== null,
    kind: kind === 'pin' || kind === 'password' ? kind : null,
  };
};

export const setSecret = async (
  kind: SecretKind,
  secret: string,
): Promise<void> => {
  const salt = Crypto.randomUUID();

  await SecureStore.setItemAsync(KEYS.salt, salt, STORE_OPTIONS);
  await SecureStore.setItemAsync(
    KEYS.secret,
    await hash(secret, salt),
    STORE_OPTIONS,
  );
  await SecureStore.setItemAsync(KEYS.kind, kind, STORE_OPTIONS);
  await writeFlag(KEYS.lockEnabled, true);
};

export interface AttemptState {
  failures: number;
  lastFailureAt: number | null;
}

export const readAttempts = async (): Promise<AttemptState> => {
  const [failures, lastFailureAt] = await Promise.all([
    SecureStore.getItemAsync(KEYS.failures),
    SecureStore.getItemAsync(KEYS.lastFailureAt),
  ]);

  return {
    failures: Number(failures ?? 0),
    lastFailureAt: lastFailureAt === null ? null : Number(lastFailureAt),
  };
};

const writeAttempts = async (state: AttemptState): Promise<void> => {
  await SecureStore.setItemAsync(
    KEYS.failures,
    String(state.failures),
    STORE_OPTIONS,
  );
  await SecureStore.setItemAsync(
    KEYS.lastFailureAt,
    String(state.lastFailureAt ?? 0),
    STORE_OPTIONS,
  );
};

export const clearAttempts = async (): Promise<void> => {
  await Promise.all([
    SecureStore.deleteItemAsync(KEYS.failures),
    SecureStore.deleteItemAsync(KEYS.lastFailureAt),
  ]);
};

export const verifySecret = async (candidate: string): Promise<boolean> => {
  const [stored, salt] = await Promise.all([
    SecureStore.getItemAsync(KEYS.secret),
    SecureStore.getItemAsync(KEYS.salt),
  ]);

  if (stored === null || salt === null) return false;

  const attempts = await readAttempts();
  if (remainingLockout(attempts.failures, attempts.lastFailureAt, Date.now())) {
    return false;
  }

  const matches = (await hash(candidate, salt)) === stored;

  if (matches) await clearAttempts();
  else {
    await writeAttempts({
      failures: attempts.failures + 1,
      lastFailureAt: Date.now(),
    });
  }

  return matches;
};

export const clearSecret = async (): Promise<void> => {
  await Promise.all([
    SecureStore.deleteItemAsync(KEYS.secret),
    SecureStore.deleteItemAsync(KEYS.salt),
    SecureStore.deleteItemAsync(KEYS.kind),
  ]);
  await writeFlag(KEYS.lockEnabled, false);
  await writeFlag(KEYS.biometrics, false);
};

export const setBiometricsEnabled = (value: boolean): Promise<void> =>
  writeFlag(KEYS.biometrics, value);

export const setWidgetLock = (value: boolean): Promise<void> =>
  writeFlag(KEYS.widgetLock, value);

export const authenticate = async (reason: string): Promise<boolean> => {
  const { available, enrolled } = await getBiometricSupport();
  if (!available || !enrolled) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    // The device passcode is not the app's secret. Allowing it as a fallback
    // hands the ledger to anyone who watched the phone being unlocked.
    disableDeviceFallback: true,
  });

  return result.success;
};
