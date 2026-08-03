import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferences';
import { buildPalette, type Palette, type ResolvedScheme } from './build';

export * from './build';

export const useResolvedScheme = (): ResolvedScheme => {
  const systemScheme = useColorScheme();
  const themeMode = usePreferencesStore((state) => state.themeMode);

  if (themeMode === 'system') return systemScheme === 'dark' ? 'dark' : 'light';
  return themeMode;
};

export const useTheme = (): Palette => {
  const scheme = useResolvedScheme();
  const accent = usePreferencesStore((state) => state.accent);
  const saturation = usePreferencesStore((state) => state.saturation);
  const colorVision = usePreferencesStore((state) => state.colorVision);
  const surfaceMode = usePreferencesStore((state) => state.surfaceMode);
  const customHue = usePreferencesStore((state) => state.customHue);

  return useMemo(
    () =>
      buildPalette(
        scheme,
        accent,
        saturation,
        colorVision,
        surfaceMode,
        customHue,
      ),
    [scheme, accent, saturation, colorVision, surfaceMode, customHue],
  );
};

export const useThemeColor = (color: keyof Palette): string =>
  useTheme()[color];
