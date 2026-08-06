import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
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
} as const;

interface FormattingState {
  hydrated: boolean;
  baseCurrency: string;
  clock: ClockFormat;
  timeZone: string;
  dateFormat: DateFormat;
  hydrate: () => Promise<void>;
  setBaseCurrency: (code: string) => Promise<void>;
  setClock: (format: ClockFormat) => Promise<void>;
  setTimeZone: (zone: string) => Promise<void>;
  setDateFormat: (format: DateFormat) => Promise<void>;
}

export const useFormattingStore = create<FormattingState>((set) => ({
  hydrated: false,
  baseCurrency: DEFAULT_BASE_CURRENCY,
  clock: 'system',
  timeZone: SYSTEM_TIME_ZONE,
  dateFormat: 'system',

  hydrate: async () => {
    const [baseCurrency, clock, timeZone, dateFormat] = await Promise.all([
      readSetting(KEYS.baseCurrency),
      readSetting(KEYS.clock),
      readSetting(KEYS.timeZone),
      readSetting(KEYS.dateFormat),
    ]);

    set({
      hydrated: true,
      baseCurrency: baseCurrency ?? DEFAULT_BASE_CURRENCY,
      clock: oneOf(clockFormats, clock, 'system'),
      timeZone: timeZone ?? SYSTEM_TIME_ZONE,
      dateFormat: oneOf(dateFormats, dateFormat, 'system'),
    });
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
}));
