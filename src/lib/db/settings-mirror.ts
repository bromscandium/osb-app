import { createMMKV, type MMKV } from 'react-native-mmkv';

let store: MMKV | null = null;

const mirror = (): MMKV => {
  store ??= createMMKV({ id: 'osb-settings' });

  return store;
};

export const readMirrored = (key: string): string | null => {
  try {
    return mirror().getString(key) ?? null;
  } catch {
    return null;
  }
};

export const mirrorSetting = (key: string, value: string): void => {
  try {
    mirror().set(key, value);
  } catch {
    return;
  }
};

export const replaceMirror = (
  rows: readonly { key: string; value: string }[],
): void => {
  try {
    const target = mirror();

    target.clearAll();
    for (const row of rows) target.set(row.key, row.value);
  } catch {
    return;
  }
};
