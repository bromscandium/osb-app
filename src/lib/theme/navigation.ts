import { DarkTheme, DefaultTheme } from 'expo-router';

import type { Palette, ResolvedScheme } from './build';

export const buildNavigationTheme = (
  scheme: ResolvedScheme,
  palette: Palette,
) => {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.card,
      text: palette.foreground,
      border: palette.border,
      notification: palette.accent,
    },
  };
};
