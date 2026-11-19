import { create } from 'zustand';

import { fetchRates, type RateTable } from '@/features/rates/domain/api';
import { fetchCryptoRates } from '@/features/rates/domain/assets';
import { fetchMetalRates } from '@/features/rates/domain/metals';
import { syncCurrencies } from '@/features/rates/domain/sync-currencies';
import { dueForRates } from '@/features/rates/domain/refresh-due';
import { readApiKey } from '@/features/settings/domain/key-store';
import {
  fetchOwnRates,
  keptRates,
  OWN_SOURCE_SLOTS,
} from '@/features/rates/domain/rate-source';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  table: 'rates.table',
  mode: 'rates.mode',
};

export const rateModes = ['manual', 'daily', 'launch'] as const;
export type RateMode = (typeof rateModes)[number];

const sameCurrency = (left: string, right: string): boolean =>
  left.trim().toUpperCase() === right.trim().toUpperCase();

interface RatesState {
  mode: RateMode;
  table: RateTable | null;
  refreshing: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: RateMode) => Promise<void>;
  refresh: (base: string) => Promise<RateTable>;
  refreshIfStale: (base: string) => Promise<RateTable | null>;
  refreshOnOpen: (base: string) => Promise<RateTable | null>;
}

const ownRates = async (base: string): Promise<Record<string, number>> => {
  const all = await Promise.all(
    Object.values(OWN_SOURCE_SLOTS).map((slot) =>
      readApiKey(slot)
        .then((template) => (template ? fetchOwnRates(template, base) : {}))
        .catch(() => ({})),
    ),
  );

  return Object.assign({}, ...all) as Record<string, number>;
};

export const useRatesStore = create<RatesState>((set, get) => ({
  mode: 'daily',
  table: null,
  refreshing: false,

  hydrate: async () => {
    const [stored, mode] = await Promise.all([
      readSetting(KEYS.table),
      readSetting(KEYS.mode),
    ]);

    set({
      mode: rateModes.find((known) => known === mode) ?? 'daily',
      table: stored ? (JSON.parse(stored) as RateTable) : null,
    });
  },

  setMode: async (mode) => {
    set({ mode });
    await writeSetting(KEYS.mode, mode);
  },

  refresh: async (base) => {
    set({ refreshing: true });

    try {
      const key = await readApiKey('rates.fiat');
      const fiat = await fetchRates(base, key).catch((failure: unknown) => {
        if (!key) throw failure;

        return fetchRates(base);
      });

      const [crypto, metals, own] = await Promise.all([
        fetchCryptoRates(base, await readApiKey('rates.crypto')).catch(
          () => ({}),
        ),
        fetchMetalRates(base).catch(() => ({})),
        ownRates(base),
      ]);

      const table: RateTable = {
        ...fiat,
        rates: keptRates(get().table, fiat.base, {
          ...fiat.rates,
          ...crypto,
          ...metals,
          ...own,
        }),
      };

      set({ table });
      await writeSetting(KEYS.table, JSON.stringify(table));
      await syncCurrencies(Object.keys(table.rates));

      return table;
    } finally {
      set({ refreshing: false });
    }
  },

  refreshIfStale: async (base) => {
    const { mode, table, refresh } = get();
    if (mode !== 'daily') return null;

    const mine =
      table !== null && sameCurrency(table.base, base) ? table.fetchedAt : null;

    return dueForRates(mine, new Date()) ? refresh(base) : null;
  },

  refreshOnOpen: async (base) => {
    const { mode, refresh, refreshIfStale } = get();

    return mode === 'launch' ? refresh(base) : refreshIfStale(base);
  },
}));
