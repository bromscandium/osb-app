import { binance } from './binance';
import { monobank } from './monobank';
import type { AccountProvider } from './types';

export const accountProviders: readonly AccountProvider[] = [monobank, binance];

export const providerById = (id: string | null): AccountProvider | null =>
  accountProviders.find((provider) => provider.id === id) ?? null;
