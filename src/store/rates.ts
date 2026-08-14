import { create } from 'zustand';

import { fetchRates, type RateTable } from '@/features/rates/domain/api';
import { fetchCryptoRates } from '@/features/rates/domain/assets';
import { fetchMetalRates } from '@/features/rates/domain/metals';
import { syncCurrencies } from '@/features/rates/domain/sync-currencies';
import {
  ANY_HOUR,
  asHour,
  dueForRates,
} from '@/features/rates/domain/refresh-hour';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  table: 'rates.table',
  mode: 'rates.mode',
  hour: 'rates.hour',
};

export const rateModes = ['manual', 'daily'] as const;
export type RateMode = (typeof rateModes)[number];

const sameCurrency = (left: string, right: string): boolean =>
  left.trim().toUpperCase() === right.trim().toUpperCase();

interface RatesState {
  mode: RateMode;
  hour: number;
  table: RateTable | null;
  refreshing: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: RateMode) => Promise<void>;
  setHour: (hour: number) => Promise<void>;
  refresh: (base: string) => Promise<RateTable>;
  refreshIfStale: (base: string) => Promise<RateTable | null>;
}

export const useRatesStore = create<RatesState>((set, get) => ({
  mode: 'daily',
  hour: ANY_HOUR,
  table: null,
  refreshing: false,

  hydrate: async () => {
    const [stored, mode, hour] = await Promise.all([
      readSetting(KEYS.table),
      readSetting(KEYS.mode),
      readSetting(KEYS.hour),
    ]);

    set({
      mode: mode === 'manual' ? 'manual' : 'daily',
      hour: asHour(hour),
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

  setHour: async (hour) => {
    const chosen = asHour(hour);

    set({ hour: chosen });
    await writeSetting(KEYS.hour, String(chosen));
  },

  refreshIfStale: async (base) => {
    const { mode, hour, table, refresh } = get();
    if (mode !== 'daily') return null;

    const mine =
      table !== null && sameCurrency(table.base, base) ? table.fetchedAt : null;

    return dueForRates(mine, new Date(), hour) ? refresh(base) : null;
  },
}));
