import { useMemo, useSyncExternalStore } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { useAppearanceStore } from '@/store/appearance';
import { chosenColors } from '@/features/appearance/domain/money-colors';
import { darkAt } from '@/features/appearance/domain/theme-schedule';
import { buildPalette, type Palette, type ResolvedScheme } from './build';

export * from './build';

const TICK_MS = 30000;

let minute = 0;
let beat: ReturnType<typeof setInterval> | null = null;
let woke: { remove: () => void } | null = null;
const listeners = new Set<() => void>();

const tick = (): void => {
  minute += 1;
  for (const listener of listeners) listener();
};

const listen = (listener: () => void): (() => void) => {
  listeners.add(listener);

  if (beat === null) {
    beat = setInterval(tick, TICK_MS);
    woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') tick();
    });
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size > 0 || beat === null) return;

    clearInterval(beat);
    beat = null;
    woke?.remove();
    woke = null;
  };
};

const idle = (): (() => void) => () => undefined;
const minuteNow = (): number => minute;

const useMinuteTick = (running: boolean): void => {
  useSyncExternalStore(running ? listen : idle, minuteNow, minuteNow);
};

export const useResolvedScheme = (): ResolvedScheme => {
  const systemScheme = useColorScheme();
  const themeMode = useAppearanceStore((state) => state.themeMode);
  const lightFrom = useAppearanceStore((state) => state.lightFrom);
  const lightTo = useAppearanceStore((state) => state.lightTo);

  useMinuteTick(themeMode === 'schedule');

  if (themeMode === 'schedule') {
    return darkAt(new Date(), { from: lightFrom, to: lightTo })
      ? 'dark'
      : 'light';
  }

  if (themeMode === 'system') return systemScheme === 'dark' ? 'dark' : 'light';

  return themeMode;
};

export const useTheme = (): Palette => {
  const scheme = useResolvedScheme();
  const accent = useAppearanceStore((state) => state.accent);
  const saturation = useAppearanceStore((state) => state.saturation);
  const colorVision = useAppearanceStore((state) => state.colorVision);
  const surfaceMode = useAppearanceStore((state) => state.surfaceMode);
  const customHue = useAppearanceStore((state) => state.customHue);
  const customSaturation = useAppearanceStore(
    (state) => state.customSaturation,
  );
  const customLightness = useAppearanceStore((state) => state.customLightness);
  const moneyColors = useAppearanceStore((state) => state.moneyColors);

  return useMemo(
    () =>
      buildPalette({
        scheme,
        accent,
        saturation,
        colorVision,
        surfaceMode,
        custom: {
          hue: customHue,
          saturation: customSaturation,
          lightness: customLightness,
        },
        chosen: chosenColors(moneyColors),
      }),
    [
      scheme,
      accent,
      saturation,
      colorVision,
      surfaceMode,
      customHue,
      customSaturation,
      customLightness,
      moneyColors,
    ],
  );
};
