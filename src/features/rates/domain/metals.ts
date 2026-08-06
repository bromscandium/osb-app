import * as SecureStore from 'expo-secure-store';

import { METALS } from './assets';

const KEY = 'rates.metalsApiKey';

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const readMetalsKey = (): Promise<string | null> =>
  SecureStore.getItemAsync(KEY);

export const writeMetalsKey = async (value: string): Promise<void> => {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    await SecureStore.deleteItemAsync(KEY);
    return;
  }

  await SecureStore.setItemAsync(KEY, trimmed, STORE_OPTIONS);
};

interface Payload {
  success?: boolean;
  rates?: Record<string, number>;
}

/**
 * metals-api authenticates by query parameter only — its documentation offers
 * no header form — so the key reaches their access logs by design. Nothing
 * here logs the URL, and the error is deliberately generic so the key cannot
 * leak through a message.
 */
export const fetchMetalRates = async (
  base: string,
): Promise<Record<string, number>> => {
  const key = await readMetalsKey();
  if (!key) return {};

  const symbols = METALS.map((metal) => metal.code).join(',');
  const response = await fetch(
    `https://metals-api.com/api/latest?access_key=${encodeURIComponent(key)}&base=${encodeURIComponent(base)}&symbols=${symbols}`,
  );

  if (!response.ok) throw new Error('Metal rates unavailable');

  const payload = (await response.json()) as Payload;
  if (payload.success === false || !payload.rates) {
    throw new Error('Metal rates unavailable');
  }

  const rates: Record<string, number> = {};
  for (const metal of METALS) {
    const rate = payload.rates[metal.code];
    if (typeof rate === 'number' && rate > 0) rates[metal.code] = rate;
  }

  return rates;
};
