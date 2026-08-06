import { create } from 'zustand';

import {
  appIconNames,
  type AppIconName,
} from '@/features/appearance/domain/app-icons';
import { applyAppIcon } from '@/features/appearance/domain/apply-app-icon';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import {
  clockFormats,
  dateFormats,
  SYSTEM_TIME_ZONE,
  type ClockFormat,
  type DateFormat,
} from '@/lib/time/display';
import { DEFAULT_BASE_CURRENCY } from '@/lib/money';
import {
  accentNames,
  colorVisionModes,
  saturationLevels,
  surfaceModes,
  DEFAULT_CUSTOM_HUE,
  normaliseHue,
  type AccentName,
  type ColorVisionMode,
  type SaturationLevel,
  type SurfaceMode,
} from '@/lib/theme/palettes';
import { clampFontScale } from '@/lib/theme/typography';
import { DEFAULT_VISIBLE_TABS, normaliseTabConfig } from '@/config/tab-config';

export const themeModes = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof themeModes)[number];

const KEYS = {
  themeMode: 'preferences.themeMode',
  fontScale: 'preferences.fontScale',
  useSystemFontScale: 'preferences.useSystemFontScale',
  accent: 'preferences.accent',
  saturation: 'preferences.saturation',
  colorVision: 'preferences.colorVision',
  surfaceMode: 'preferences.surfaceMode',
  baseCurrency: 'preferences.baseCurrency',
  keepDrawerOpen: 'preferences.keepDrawerOpen',
  customSaturation: 'preferences.customSaturation',
  customLightness: 'preferences.customLightness',
  appIcon: 'preferences.appIcon',
  clock: 'preferences.clock',
  timeZone: 'preferences.timeZone',
  dateFormat: 'preferences.dateFormat',
  customHue: 'preferences.customHue',
  visibleTabs: 'preferences.visibleTabs',
} as const;

interface PreferencesState {
  hydrated: boolean;
  themeMode: ThemeMode;
  fontScale: number;
  useSystemFontScale: boolean;
  accent: AccentName;
  saturation: SaturationLevel;
  colorVision: ColorVisionMode;
  surfaceMode: SurfaceMode;
  baseCurrency: string;
  keepDrawerOpen: boolean;
  customHue: number;
  customSaturation: number;
  customLightness: number;
  appIcon: AppIconName;
  clock: ClockFormat;
  timeZone: string;
  dateFormat: DateFormat;
  visibleTabs: string[];
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setFontScale: (scale: number) => Promise<void>;
  setUseSystemFontScale: (value: boolean) => Promise<void>;
  setAccent: (accent: AccentName) => Promise<void>;
  setSaturation: (level: SaturationLevel) => Promise<void>;
  setColorVision: (mode: ColorVisionMode) => Promise<void>;
  setSurfaceMode: (mode: SurfaceMode) => Promise<void>;
  setBaseCurrency: (code: string) => Promise<void>;
  setKeepDrawerOpen: (value: boolean) => Promise<void>;
  setCustomHue: (hue: number) => Promise<void>;
  setCustomShade: (saturation: number, lightness: number) => Promise<void>;
  setAppIcon: (name: AppIconName) => Promise<void>;
  setClock: (format: ClockFormat) => Promise<void>;
  setTimeZone: (zone: string) => Promise<void>;
  setDateFormat: (format: DateFormat) => Promise<void>;
  setVisibleTabs: (tabs: readonly string[]) => Promise<void>;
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
  surfaceMode: 'tinted',
  baseCurrency: DEFAULT_BASE_CURRENCY,
  keepDrawerOpen: false,
  customHue: DEFAULT_CUSTOM_HUE,
  customSaturation: 70,
  customLightness: 40,
  appIcon: 'default',
  clock: 'system',
  timeZone: SYSTEM_TIME_ZONE,
  dateFormat: 'system',
  visibleTabs: DEFAULT_VISIBLE_TABS,

  hydrate: async () => {
    const [
      mode,
      scale,
      systemScale,
      accent,
      saturation,
      colorVision,
      surfaceMode,
      baseCurrency,
      keepDrawerOpen,
      customSaturation,
      customLightness,
      appIcon,
      clock,
      timeZone,
      dateFormat,
      customHue,
      visibleTabs,
    ] = await Promise.all([
      readSetting(KEYS.themeMode),
      readSetting(KEYS.fontScale),
      readSetting(KEYS.useSystemFontScale),
      readSetting(KEYS.accent),
      readSetting(KEYS.saturation),
      readSetting(KEYS.colorVision),
      readSetting(KEYS.surfaceMode),
      readSetting(KEYS.baseCurrency),
      readSetting(KEYS.keepDrawerOpen),
      readSetting(KEYS.customSaturation),
      readSetting(KEYS.customLightness),
      readSetting(KEYS.appIcon),
      readSetting(KEYS.clock),
      readSetting(KEYS.timeZone),
      readSetting(KEYS.dateFormat),
      readSetting(KEYS.customHue),
      readSetting(KEYS.visibleTabs),
    ]);

    set({
      hydrated: true,
      themeMode: oneOf(themeModes, mode, 'system'),
      fontScale: scale ? clampFontScale(Number(scale)) : 1,
      useSystemFontScale: systemScale !== 'false',
      accent: oneOf(accentNames, accent, 'teal'),
      saturation: oneOf(saturationLevels, saturation, 'normal'),
      colorVision: oneOf(colorVisionModes, colorVision, 'default'),
      surfaceMode: oneOf(surfaceModes, surfaceMode, 'tinted'),
      baseCurrency: baseCurrency ?? DEFAULT_BASE_CURRENCY,
      keepDrawerOpen: keepDrawerOpen === 'true',
      customSaturation: Number(customSaturation ?? 70),
      customLightness: Number(customLightness ?? 40),
      appIcon: oneOf(appIconNames, appIcon, 'default'),
      clock: oneOf(clockFormats, clock, 'system'),
      timeZone: timeZone ?? SYSTEM_TIME_ZONE,
      dateFormat: oneOf(dateFormats, dateFormat, 'system'),
      customHue: customHue
        ? normaliseHue(Number(customHue))
        : DEFAULT_CUSTOM_HUE,
      visibleTabs: normaliseTabConfig(
        visibleTabs ? visibleTabs.split(',') : DEFAULT_VISIBLE_TABS,
      ),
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

  setSurfaceMode: async (surfaceMode) => {
    set({ surfaceMode });
    await writeSetting(KEYS.surfaceMode, surfaceMode);
  },

  setKeepDrawerOpen: async (keepDrawerOpen) => {
    set({ keepDrawerOpen });
    await writeSetting(KEYS.keepDrawerOpen, String(keepDrawerOpen));
  },

  setBaseCurrency: async (baseCurrency) => {
    set({ baseCurrency });
    await writeSetting(KEYS.baseCurrency, baseCurrency);
  },

  setClock: async (clock) => {
    set({ clock });
    await writeSetting(KEYS.clock, clock);
  },

  setDateFormat: async (dateFormat) => {
    set({ dateFormat });
    await writeSetting(KEYS.dateFormat, dateFormat);
  },

  setTimeZone: async (timeZone) => {
    set({ timeZone });
    await writeSetting(KEYS.timeZone, timeZone);
  },

  setAppIcon: async (appIcon) => {
    set({ appIcon });
    await writeSetting(KEYS.appIcon, appIcon);
    await applyAppIcon(appIcon);
  },

  setCustomShade: async (customSaturation, customLightness) => {
    set({ customSaturation, customLightness });
    await writeSetting(KEYS.customSaturation, String(customSaturation));
    await writeSetting(KEYS.customLightness, String(customLightness));
  },

  setCustomHue: async (hue) => {
    const customHue = normaliseHue(hue);
    set({ customHue });
    await writeSetting(KEYS.customHue, String(customHue));
  },

  setVisibleTabs: async (tabs) => {
    const visibleTabs = normaliseTabConfig(tabs);
    set({ visibleTabs });
    await writeSetting(KEYS.visibleTabs, visibleTabs.join(','));
  },
}));
