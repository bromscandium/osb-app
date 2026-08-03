import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'security.pin';
const LOCK_ENABLED_KEY = 'security.lockEnabled';
const BIOMETRICS_KEY = 'security.biometricsEnabled';

export interface LockSettings {
  lockEnabled: boolean;
  biometricsEnabled: boolean;
  hasPin: boolean;
}

export interface BiometricSupport {
  available: boolean;
  enrolled: boolean;
}

const readFlag = async (key: string): Promise<boolean> =>
  (await SecureStore.getItemAsync(key)) === 'true';

const writeFlag = (key: string, value: boolean): Promise<void> =>
  SecureStore.setItemAsync(key, String(value));

export const getBiometricSupport = async (): Promise<BiometricSupport> => {
  const [available, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);

  return { available, enrolled };
};

export const getLockSettings = async (): Promise<LockSettings> => {
  const [lockEnabled, biometricsEnabled, pin] = await Promise.all([
    readFlag(LOCK_ENABLED_KEY),
    readFlag(BIOMETRICS_KEY),
    SecureStore.getItemAsync(PIN_KEY),
  ]);

  return { lockEnabled, biometricsEnabled, hasPin: pin !== null };
};

export const setPin = (pin: string): Promise<void> =>
  SecureStore.setItemAsync(PIN_KEY, pin, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

export const clearPin = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(PIN_KEY);
  await writeFlag(LOCK_ENABLED_KEY, false);
  await writeFlag(BIOMETRICS_KEY, false);
};

export const verifyPin = async (candidate: string): Promise<boolean> => {
  const stored = await SecureStore.getItemAsync(PIN_KEY);
  return stored !== null && stored === candidate;
};

export const setLockEnabled = (value: boolean): Promise<void> =>
  writeFlag(LOCK_ENABLED_KEY, value);

export const setBiometricsEnabled = (value: boolean): Promise<void> =>
  writeFlag(BIOMETRICS_KEY, value);

export const authenticate = async (reason: string): Promise<boolean> => {
  const { available, enrolled } = await getBiometricSupport();
  if (!available || !enrolled) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    disableDeviceFallback: false,
  });

  return result.success;
};
