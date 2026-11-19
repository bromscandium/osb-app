import {
  DRAFT_FIRST_KEY,
  draftFirst,
} from '@/features/banks/domain/draft-first';
import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { readMirrored } from '@/lib/db/settings-mirror';

const KEYS = {
  suggestItems: 'transactions.suggestItems',
  separateItems: 'transactions.separateItems',
  fillsAmount: 'transactions.fillsAmount',
  fillsCurrency: 'transactions.fillsCurrency',
  fillsAccount: 'transactions.fillsAccount',
  fillsCategory: 'transactions.fillsCategory',
  fillsNote: 'transactions.fillsNote',
  fillsTags: 'transactions.fillsTags',
  fromLast: 'transactions.fromLast',
  assistantButton: 'transactions.assistantButton',
  assistantVoiceFirst: 'transactions.assistantVoiceFirst',
  assistantAutoSave: 'transactions.assistantAutoSave',
  assistantDigest: 'transactions.assistantDigest',
  bankDraftFirst: DRAFT_FIRST_KEY,
  scanReceipts: 'transactions.scanReceipts',
} as const;

export type TransactionPref = keyof typeof KEYS;

const DEFAULTS: Record<TransactionPref, boolean> = {
  suggestItems: true,
  separateItems: false,
  fillsAmount: true,
  fillsCurrency: true,
  fillsAccount: true,
  fillsCategory: true,
  fillsNote: false,
  fillsTags: false,
  fromLast: false,
  assistantButton: true,
  assistantVoiceFirst: false,
  assistantAutoSave: false,
  assistantDigest: true,
  bankDraftFirst: draftFirst(null),
  scanReceipts: false,
};

interface TransactionPrefsState extends Record<TransactionPref, boolean> {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  set: (key: TransactionPref, value: boolean) => Promise<void>;
}

const asBoolean = (stored: string | null, fallback: boolean): boolean =>
  stored === null || stored === '' ? fallback : stored === 'true';

const NAMES = Object.keys(KEYS) as TransactionPref[];

const prefsFrom = (stored: readonly (string | null)[]) =>
  Object.fromEntries(
    NAMES.map((name, at) => [
      name,
      asBoolean(stored[at] ?? null, DEFAULTS[name]),
    ]),
  ) as Record<TransactionPref, boolean>;

export const useTransactionPrefs = create<TransactionPrefsState>((set) => ({
  ...prefsFrom(NAMES.map((name) => readMirrored(KEYS[name]))),
  hydrated: false,

  hydrate: async () => {
    const stored = await Promise.all(
      NAMES.map((name) => readSetting(KEYS[name])),
    );

    set({ ...prefsFrom(stored), hydrated: true });
  },

  set: async (key, value) => {
    set({ [key]: value } as Partial<TransactionPrefsState>);
    await writeSetting(KEYS[key], String(value));
  },
}));
