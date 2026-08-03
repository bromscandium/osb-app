import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

import type { SecretKind } from './policy';

export * from './policy';

const KEYS = {
  secret: 'security.secretHash',
  salt: 'security.secretSalt',
  kind: 'security.secretKind',
  lockEnabled: 'security.lockEnabled',
  biometrics: 'security.biometricsEnabled',
} as const;

export interface LockSettings {
  lockEnabled: boolean;
  biometricsEnabled: boolean;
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
  const [lockEnabled, biometricsEnabled, secret, kind] = await Promise.all([
    readFlag(KEYS.lockEnabled),
    readFlag(KEYS.biometrics),
    SecureStore.getItemAsync(KEYS.secret),
    SecureStore.getItemAsync(KEYS.kind),
  ]);

  return {
    lockEnabled,
    biometricsEnabled,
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

export const verifySecret = async (candidate: string): Promise<boolean> => {
  const [stored, salt] = await Promise.all([
    SecureStore.getItemAsync(KEYS.secret),
    SecureStore.getItemAsync(KEYS.salt),
  ]);

  if (stored === null || salt === null) return false;
  return (await hash(candidate, salt)) === stored;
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

export const authenticate = async (reason: string): Promise<boolean> => {
  const { available, enrolled } = await getBiometricSupport();
  if (!available || !enrolled) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    disableDeviceFallback: false,
  });

  return result.success;
};
