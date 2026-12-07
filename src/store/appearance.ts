import { create } from 'zustand';

import {
  appIconNames,
  type AppIconName,
} from '@/features/appearance/domain/app-icons';
import { applyAppIcon } from '@/features/appearance/domain/apply-app-icon';
import {
  asMoneyColor,
  moneyRoles,
  type MoneyColors,
  type MoneyRole,
} from '@/features/appearance/domain/money-colors';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { readMirrored } from '@/lib/db/settings-mirror';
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
import {
  DEFAULT_LIGHT_WINDOW,
  readMinutes,
} from '@/features/appearance/domain/theme-schedule';
import { oneOf } from './persisted';

const SETTLE_MS = 250;

const pending = new Map<string, ReturnType<typeof setTimeout>>();

const keepLater = (key: string, value: string): Promise<void> => {
  const held = pending.get(key);
  if (held) clearTimeout(held);

  pending.set(
    key,
    setTimeout(() => {
      pending.delete(key);
      void writeSetting(key, value);
    }, SETTLE_MS),
  );

  return Promise.resolve();
};

export const themeModes = ['system', 'light', 'dark', 'schedule'] as const;
export type ThemeMode = (typeof themeModes)[number];

const KEYS = {
  themeMode: 'preferences.themeMode',
  lightFrom: 'preferences.lightFrom',
  lightTo: 'preferences.lightTo',
  fontScale: 'preferences.fontScale',
  useSystemFontScale: 'preferences.useSystemFontScale',
  accent: 'preferences.accent',
  saturation: 'preferences.saturation',
  colorVision: 'preferences.colorVision',
  surfaceMode: 'preferences.surfaceMode',
  customSaturation: 'preferences.customSaturation',
  customLightness: 'preferences.customLightness',
  customHue: 'preferences.customHue',
  appIcon: 'preferences.appIcon',
  moneyColor: 'preferences.moneyColor',
} as const;

interface AppearanceState {
  hydrated: boolean;
  themeMode: ThemeMode;
  lightFrom: number;
  lightTo: number;
  fontScale: number;
  useSystemFontScale: boolean;
  accent: AccentName;
  saturation: SaturationLevel;
  colorVision: ColorVisionMode;
  surfaceMode: SurfaceMode;
  customHue: number;
  customSaturation: number;
  customLightness: number;
  appIcon: AppIconName;
  changingIcon: boolean;
  moneyColors: MoneyColors;
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setLightWindow: (from: number, to: number) => Promise<void>;
  setFontScale: (scale: number) => Promise<void>;
  setUseSystemFontScale: (value: boolean) => Promise<void>;
  setAccent: (accent: AccentName) => Promise<void>;
  setSaturation: (level: SaturationLevel) => Promise<void>;
  setColorVision: (mode: ColorVisionMode) => Promise<void>;
  setSurfaceMode: (mode: SurfaceMode) => Promise<void>;
  setCustomShade: (saturation: number, lightness: number) => Promise<void>;
  setCustomHue: (hue: number) => Promise<void>;
  setAppIcon: (icon: AppIconName) => Promise<void>;
  setMoneyColor: (role: MoneyRole, color: string | null) => Promise<void>;
}

type SettingReader = (key: string) => string | null;

const settingKeys = (): string[] => [
  ...Object.values(KEYS).filter((key) => key !== KEYS.moneyColor),
  ...moneyRoles.map((role) => `${KEYS.moneyColor}.${role}`),
];

const appearanceFrom = (read: SettingReader) => {
  const scale = read(KEYS.fontScale);
  const customHue = read(KEYS.customHue);

  return {
    themeMode: oneOf(themeModes, read(KEYS.themeMode), 'system'),
    fontScale: scale ? clampFontScale(Number(scale)) : 1,
    useSystemFontScale: read(KEYS.useSystemFontScale) !== 'false',
    accent: oneOf(accentNames, read(KEYS.accent), 'teal'),
    saturation: oneOf(saturationLevels, read(KEYS.saturation), 'normal'),
    colorVision: oneOf(colorVisionModes, read(KEYS.colorVision), 'default'),
    surfaceMode: oneOf(surfaceModes, read(KEYS.surfaceMode), 'tinted'),
    customSaturation: Number(read(KEYS.customSaturation) ?? 70),
    customLightness: Number(read(KEYS.customLightness) ?? 40),
    customHue: customHue ? normaliseHue(Number(customHue)) : DEFAULT_CUSTOM_HUE,
    appIcon: oneOf(appIconNames, read(KEYS.appIcon), 'default'),
    lightFrom: readMinutes(read(KEYS.lightFrom), DEFAULT_LIGHT_WINDOW.from),
    lightTo: readMinutes(read(KEYS.lightTo), DEFAULT_LIGHT_WINDOW.to),
    moneyColors: Object.fromEntries(
      moneyRoles.map((role) => [
        role,
        asMoneyColor(read(`${KEYS.moneyColor}.${role}`)),
      ]),
    ) as MoneyColors,
  };
};

export const useAppearanceStore = create<AppearanceState>((set, get) => ({
  hydrated: false,
  changingIcon: false,
  ...appearanceFrom(readMirrored),

  hydrate: async () => {
    const keys = settingKeys();
    const values = await Promise.all(keys.map((key) => readSetting(key)));
    const stored = new Map(
      keys.map((key, index) => [key, values[index] ?? null]),
    );

    set({
      hydrated: true,
      ...appearanceFrom((key) => stored.get(key) ?? null),
    });
  },

  setThemeMode: async (themeMode) => {
    set({ themeMode });
    await writeSetting(KEYS.themeMode, themeMode);
  },

  setLightWindow: async (lightFrom, lightTo) => {
    set({ lightFrom, lightTo });
    await writeSetting(KEYS.lightFrom, String(lightFrom));
    await writeSetting(KEYS.lightTo, String(lightTo));
  },

  setFontScale: async (scale) => {
    const fontScale = clampFontScale(scale);
    set({ fontScale });
    await keepLater(KEYS.fontScale, String(fontScale));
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

  setMoneyColor: async (role, color) => {
    const chosen = asMoneyColor(color);

    set((state) => ({ moneyColors: { ...state.moneyColors, [role]: chosen } }));
    await writeSetting(`${KEYS.moneyColor}.${role}`, chosen ?? '');
  },

  setAppIcon: async (appIcon) => {
    if (get().changingIcon) return;

    set({ changingIcon: true });

    try {
      if (!(await applyAppIcon(appIcon))) return;
      set({ appIcon });
      await writeSetting(KEYS.appIcon, appIcon);
    } finally {
      set({ changingIcon: false });
    }
  },
}));
