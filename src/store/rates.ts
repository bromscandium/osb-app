import { create } from 'zustand';

import { fetchRates, type RateTable } from '@/features/rates/domain/api';
import { fetchCryptoRates } from '@/features/rates/domain/assets';
import { fetchMetalRates } from '@/features/rates/domain/metals';
import { syncCurrencies } from '@/features/rates/domain/sync-currencies';
import {
  ANY_TIME,
  asRefreshTime,
  dueForRates,
  refreshTimeText,
  type RefreshTime,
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
  time: RefreshTime;
  table: RateTable | null;
  refreshing: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: RateMode) => Promise<void>;
  setTime: (time: RefreshTime) => Promise<void>;
  refresh: (base: string) => Promise<RateTable>;
  refreshIfStale: (base: string) => Promise<RateTable | null>;
}

export const useRatesStore = create<RatesState>((set, get) => ({
  mode: 'daily',
  time: ANY_TIME,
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
      time: asRefreshTime(hour),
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

  setTime: async (time) => {
    const chosen = asRefreshTime(refreshTimeText(time));

    set({ time: chosen });
    await writeSetting(KEYS.hour, refreshTimeText(chosen));
  },

  refreshIfStale: async (base) => {
    const { mode, time, table, refresh } = get();
    if (mode !== 'daily') return null;

    const mine =
      table !== null && sameCurrency(table.base, base) ? table.fetchedAt : null;

    return dueForRates(mine, new Date(), time) ? refresh(base) : null;
  },
}));
