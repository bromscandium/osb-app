import { useEffect, useMemo, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { useAppearanceStore } from '@/store/appearance';
import { chosenColors } from '@/features/appearance/domain/money-colors';
import { darkAt } from '@/features/appearance/domain/theme-schedule';
import { buildPalette, type Palette, type ResolvedScheme } from './build';

export * from './build';

const TICK_MS = 30000;

const useMinuteTick = (running: boolean): number => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;

    const beat = setInterval(() => setTick((held) => held + 1), TICK_MS);
    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') setTick((held) => held + 1);
    });

    return () => {
      clearInterval(beat);
      woke.remove();
    };
  }, [running]);

  return tick;
};

export const useResolvedScheme = (): ResolvedScheme => {
  const systemScheme = useColorScheme();
  const themeMode = useAppearanceStore((state) => state.themeMode);
  const darkFrom = useAppearanceStore((state) => state.darkFrom);
  const darkTo = useAppearanceStore((state) => state.darkTo);

  const tick = useMinuteTick(themeMode === 'schedule');

  return useMemo(() => {
    if (themeMode === 'schedule') {
      return darkAt(new Date(), { from: darkFrom, to: darkTo })
        ? 'dark'
        : 'light';
    }

    if (themeMode === 'system')
      return systemScheme === 'dark' ? 'dark' : 'light';

    return themeMode;
  }, [themeMode, systemScheme, darkFrom, darkTo, tick]);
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
      buildPalette(
        scheme,
        accent,
        saturation,
        colorVision,
        surfaceMode,
        customHue,
        customSaturation,
        customLightness,
        chosenColors(moneyColors),
      ),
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
