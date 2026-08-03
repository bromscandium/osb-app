import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/settings-repo';
import {
  accentNames,
  colorVisionModes,
  saturationLevels,
  type AccentName,
  type ColorVisionMode,
  type SaturationLevel,
} from '@/lib/theme/palettes';
import { clampFontScale } from '@/lib/theme/typography';

export const themeModes = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof themeModes)[number];

const KEYS = {
  themeMode: 'preferences.themeMode',
  fontScale: 'preferences.fontScale',
  useSystemFontScale: 'preferences.useSystemFontScale',
  accent: 'preferences.accent',
  saturation: 'preferences.saturation',
  colorVision: 'preferences.colorVision',
} as const;

interface PreferencesState {
  hydrated: boolean;
  themeMode: ThemeMode;
  fontScale: number;
  useSystemFontScale: boolean;
  accent: AccentName;
  saturation: SaturationLevel;
  colorVision: ColorVisionMode;
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setFontScale: (scale: number) => Promise<void>;
  setUseSystemFontScale: (value: boolean) => Promise<void>;
  setAccent: (accent: AccentName) => Promise<void>;
  setSaturation: (level: SaturationLevel) => Promise<void>;
  setColorVision: (mode: ColorVisionMode) => Promise<void>;
}

const oneOf = <T extends string>(
  allowed: readonly T[],
  value: string | null,
  fallback: T,
): T =>
  value !== null && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;

export const usePreferencesStore = create<PreferencesState>((set) => ({
  hydrated: false,
  themeMode: 'system',
  fontScale: 1,
  useSystemFontScale: true,
  accent: 'teal',
  saturation: 'normal',
  colorVision: 'default',

  hydrate: async () => {
    const [mode, scale, systemScale, accent, saturation, colorVision] =
      await Promise.all([
        readSetting(KEYS.themeMode),
        readSetting(KEYS.fontScale),
        readSetting(KEYS.useSystemFontScale),
        readSetting(KEYS.accent),
        readSetting(KEYS.saturation),
        readSetting(KEYS.colorVision),
      ]);

    set({
      hydrated: true,
      themeMode: oneOf(themeModes, mode, 'system'),
      fontScale: scale ? clampFontScale(Number(scale)) : 1,
      useSystemFontScale: systemScale !== 'false',
      accent: oneOf(accentNames, accent, 'teal'),
      saturation: oneOf(saturationLevels, saturation, 'normal'),
      colorVision: oneOf(colorVisionModes, colorVision, 'default'),
    });
  },

  setThemeMode: async (themeMode) => {
    set({ themeMode });
    await writeSetting(KEYS.themeMode, themeMode);
  },

  setFontScale: async (scale) => {
    const fontScale = clampFontScale(scale);
    set({ fontScale });
    await writeSetting(KEYS.fontScale, String(fontScale));
  },

  setUseSystemFontScale: async (useSystemFontScale) => {
    set({ useSystemFontScale });
    await writeSetting(KEYS.useSystemFontScale, String(useSystemFontScale));
  },

  setAccent: async (accent) => {
    set({ accent });
    await writeSetting(KEYS.accent, accent);
  },

  setSaturation: async (saturation) => {
    set({ saturation });
    await writeSetting(KEYS.saturation, saturation);
  },

  setColorVision: async (colorVision) => {
    set({ colorVision });
    await writeSetting(KEYS.colorVision, colorVision);
  },
}));
