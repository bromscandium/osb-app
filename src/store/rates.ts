import { create } from 'zustand';

import { fetchRates, type RateTable } from '@/features/rates/domain/api';
import { fetchCryptoRates } from '@/features/rates/domain/assets';
import { fetchMetalRates } from '@/features/rates/domain/metals';
import { syncCurrencies } from '@/features/rates/domain/sync-currencies';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  table: 'rates.table',
  mode: 'rates.mode',
};

export const rateModes = ['manual', 'daily'] as const;
export type RateMode = (typeof rateModes)[number];

const isSameDay = (iso: string, now: Date): boolean =>
  iso.slice(0, 10) === now.toISOString().slice(0, 10);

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
}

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
      mode: mode === 'manual' ? 'manual' : 'daily',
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
      const fiat = await fetchRates(base);

      const [crypto, metals] = await Promise.all([
        fetchCryptoRates(base).catch(() => ({})),
        fetchMetalRates(base).catch(() => ({})),
      ]);

      const table: RateTable = {
        ...fiat,
        rates: { ...fiat.rates, ...crypto, ...metals },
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

    const fresh =
      table !== null &&
      sameCurrency(table.base, base) &&
      isSameDay(table.fetchedAt, new Date());

    return fresh ? null : refresh(base);
  },
}));
