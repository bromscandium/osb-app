import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferences';

const palette = {
  light: {
    background: '#FFFFFF',
    foreground: '#131F1E',
    card: '#FFFFFF',
    border: '#DEE9E7',
    primary: '#0F766E',
    accent: '#14B8A6',
    muted: '#F2F7F6',
    mutedForeground: '#6B7A78',
    income: '#249A63',
    expense: '#C63333',
    transfer: '#3A70C4',
  },
  dark: {
    background: '#0C1817',
    foreground: '#F0F6F5',
    card: '#111F1E',
    border: '#2A3B3A',
    primary: '#14B8A6',
    accent: '#28CBBA',
    muted: '#1A2C2A',
    mutedForeground: '#9BAFAC',
    income: '#39B87B',
    expense: '#D45151',
    transfer: '#5B92E5',
  },
} as const;

export type ThemeColor = keyof typeof palette.light;
export type ResolvedScheme = keyof typeof palette;

export const useResolvedScheme = (): ResolvedScheme => {
  const systemScheme = useColorScheme();
  const themeMode = usePreferencesStore((state) => state.themeMode);

  if (themeMode === 'system') return systemScheme === 'dark' ? 'dark' : 'light';
  return themeMode;
};

export const useTheme = () => palette[useResolvedScheme()];

export const useThemeColor = (color: ThemeColor): string => useTheme()[color];

export { palette };
