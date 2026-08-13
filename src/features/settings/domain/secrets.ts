import * as SecureStore from 'expo-secure-store';

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const readSecret = (id: string): Promise<string | null> =>
  SecureStore.getItemAsync(id);

export const writeSecret = async (id: string, value: string): Promise<void> => {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    await SecureStore.deleteItemAsync(id);
    return;
  }

  await SecureStore.setItemAsync(id, trimmed, STORE_OPTIONS);
};
