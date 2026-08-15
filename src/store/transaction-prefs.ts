import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  suggestItems: 'transactions.suggestItems',
  fillsAmount: 'transactions.fillsAmount',
  fillsAccount: 'transactions.fillsAccount',
  fillsCategory: 'transactions.fillsCategory',
} as const;

interface TransactionPrefsState {
  hydrated: boolean;
  suggestItems: boolean;
  fillsAmount: boolean;
  fillsAccount: boolean;
  fillsCategory: boolean;
  hydrate: () => Promise<void>;
  set: (key: keyof typeof KEYS, value: boolean) => Promise<void>;
}

const asBoolean = (stored: string | null, fallback: boolean): boolean =>
  stored === null || stored === '' ? fallback : stored === 'true';

export const useTransactionPrefs = create<TransactionPrefsState>((set) => ({
  hydrated: false,
  suggestItems: true,
  fillsAmount: true,
  fillsAccount: true,
  fillsCategory: true,

  hydrate: async () => {
    const [suggestItems, fillsAmount, fillsAccount, fillsCategory] =
      await Promise.all([
        readSetting(KEYS.suggestItems),
        readSetting(KEYS.fillsAmount),
        readSetting(KEYS.fillsAccount),
        readSetting(KEYS.fillsCategory),
      ]);

    set({
      hydrated: true,
      suggestItems: asBoolean(suggestItems, true),
      fillsAmount: asBoolean(fillsAmount, true),
      fillsAccount: asBoolean(fillsAccount, true),
      fillsCategory: asBoolean(fillsCategory, true),
    });
  },

  set: async (key, value) => {
    set({ [key]: value } as Partial<TransactionPrefsState>);
    await writeSetting(KEYS[key], String(value));
  },
}));
