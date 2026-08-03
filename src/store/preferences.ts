import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/settings-repo';
import { clampFontScale } from '@/lib/theme/typography';

export const themeModes = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof themeModes)[number];

const THEME_KEY = 'preferences.themeMode';
const FONT_SCALE_KEY = 'preferences.fontScale';
const SYSTEM_FONT_KEY = 'preferences.useSystemFontScale';

interface PreferencesState {
  hydrated: boolean;
  themeMode: ThemeMode;
  fontScale: number;
  useSystemFontScale: boolean;
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setFontScale: (scale: number) => Promise<void>;
  setUseSystemFontScale: (value: boolean) => Promise<void>;
}

const isThemeMode = (value: string | null): value is ThemeMode =>
  value !== null && (themeModes as readonly string[]).includes(value);

export const usePreferencesStore = create<PreferencesState>((set) => ({
  hydrated: false,
  themeMode: 'system',
  fontScale: 1,
  useSystemFontScale: true,

  hydrate: async () => {
    const [mode, scale, systemScale] = await Promise.all([
      readSetting(THEME_KEY),
      readSetting(FONT_SCALE_KEY),
      readSetting(SYSTEM_FONT_KEY),
    ]);

    set({
      hydrated: true,
      themeMode: isThemeMode(mode) ? mode : 'system',
      fontScale: scale ? clampFontScale(Number(scale)) : 1,
      useSystemFontScale: systemScale !== 'false',
    });
  },

  setThemeMode: async (mode) => {
    set({ themeMode: mode });
    await writeSetting(THEME_KEY, mode);
  },

  setFontScale: async (scale) => {
    const clamped = clampFontScale(scale);
    set({ fontScale: clamped });
    await writeSetting(FONT_SCALE_KEY, String(clamped));
  },

  setUseSystemFontScale: async (value) => {
    set({ useSystemFontScale: value });
    await writeSetting(SYSTEM_FONT_KEY, String(value));
  },
}));
