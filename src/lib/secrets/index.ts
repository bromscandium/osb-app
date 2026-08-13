import * as SecureStore from 'expo-secure-store';

const OPTIONS: SecureStore.SecureStoreOptions = {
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

  await SecureStore.setItemAsync(id, trimmed, OPTIONS);
};

export const putSecret = (id: string, value: string): Promise<void> =>
  SecureStore.setItemAsync(id, value, OPTIONS);

export const dropSecret = (id: string): Promise<void> =>
  SecureStore.deleteItemAsync(id);
