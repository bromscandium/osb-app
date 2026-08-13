import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useAppearanceStore } from '@/store/appearance';
import { chosenColors } from '@/features/appearance/domain/money-colors';
import { buildPalette, type Palette, type ResolvedScheme } from './build';

export * from './build';

export const useResolvedScheme = (): ResolvedScheme => {
  const systemScheme = useColorScheme();
  const themeMode = useAppearanceStore((state) => state.themeMode);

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
