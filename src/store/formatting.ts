import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { applyLanguage, detectLanguage, resolveLanguage } from '@/lib/i18n';
import { DEFAULT_BASE_CURRENCY } from '@/lib/money';
import {
  clockFormats,
  dateFormats,
  SYSTEM_TIME_ZONE,
  type ClockFormat,
  type DateFormat,
} from '@/lib/time/display';
import { oneOf } from './persisted';

const KEYS = {
  baseCurrency: 'preferences.baseCurrency',
  clock: 'preferences.clock',
  timeZone: 'preferences.timeZone',
  dateFormat: 'preferences.dateFormat',
  language: 'preferences.language',
} as const;

interface FormattingState {
  hydrated: boolean;
  baseCurrency: string;
  clock: ClockFormat;
  timeZone: string;
  dateFormat: DateFormat;
  language: string;
  hydrate: () => Promise<void>;
  setBaseCurrency: (code: string) => Promise<void>;
  setClock: (format: ClockFormat) => Promise<void>;
  setTimeZone: (zone: string) => Promise<void>;
  setDateFormat: (format: DateFormat) => Promise<void>;
  setLanguage: (code: string) => Promise<void>;
}

export const useFormattingStore = create<FormattingState>((set) => ({
  hydrated: false,
  baseCurrency: DEFAULT_BASE_CURRENCY,
  clock: 'system',
  timeZone: SYSTEM_TIME_ZONE,
  dateFormat: 'system',
  language: detectLanguage(),

  hydrate: async () => {
    const [baseCurrency, clock, timeZone, dateFormat, stored] =
      await Promise.all([
        readSetting(KEYS.baseCurrency),
        readSetting(KEYS.clock),
        readSetting(KEYS.timeZone),
        readSetting(KEYS.dateFormat),
        readSetting(KEYS.language),
      ]);

    const language = resolveLanguage(stored) ?? detectLanguage();

    set({
      hydrated: true,
      baseCurrency: baseCurrency ?? DEFAULT_BASE_CURRENCY,
      clock: oneOf(clockFormats, clock, 'system'),
      timeZone: timeZone ?? SYSTEM_TIME_ZONE,
      dateFormat: oneOf(dateFormats, dateFormat, 'system'),
      language,
    });

    await applyLanguage(language).catch(() => undefined);
  },

  setBaseCurrency: async (baseCurrency) => {
    set({ baseCurrency });
    await writeSetting(KEYS.baseCurrency, baseCurrency);
  },

  setClock: async (clock) => {
    set({ clock });
    await writeSetting(KEYS.clock, clock);
  },

  setTimeZone: async (timeZone) => {
    set({ timeZone });
    await writeSetting(KEYS.timeZone, timeZone);
  },

  setDateFormat: async (dateFormat) => {
    set({ dateFormat });
    await writeSetting(KEYS.dateFormat, dateFormat);
  },

  setLanguage: async (code) => {
    const language = resolveLanguage(code);
    if (!language) return;

    set({ language });
    await writeSetting(KEYS.language, language);
    await applyLanguage(language);
  },
}));
