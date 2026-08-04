import type { TranslationKey } from '@/lib/i18n/keys';

export const appIconNames = [
  'default',
  'light',
  'dark',
  'accentOnLight',
  'accentOnDark',
  'accentFillLight',
  'accentFillDark',
] as const;

export type AppIconName = (typeof appIconNames)[number];

export interface AppIconOption {
  name: AppIconName;
  labelKey: TranslationKey;
  /** The name the native side knows it by; null restores the built-in icon. */
  alternate: string | null;
  background: string | null;
  chart: string | null;
}

export const APP_ICONS: AppIconOption[] = [
  {
    name: 'default',
    labelKey: 'appearance.icons.default',
    alternate: null,
    background: null,
    chart: null,
  },
  {
    name: 'light',
    labelKey: 'appearance.icons.light',
    alternate: 'icon-light',
    background: '#FFFFFF',
    chart: '#101010',
  },
  {
    name: 'dark',
    labelKey: 'appearance.icons.dark',
    alternate: 'icon-dark',
    background: '#101010',
    chart: '#FFFFFF',
  },
  {
    name: 'accentOnLight',
    labelKey: 'appearance.icons.accentOnLight',
    alternate: 'icon-accent-on-light',
    background: '#FFFFFF',
    chart: null,
  },
  {
    name: 'accentOnDark',
    labelKey: 'appearance.icons.accentOnDark',
    alternate: 'icon-accent-on-dark',
    background: '#101010',
    chart: null,
  },
  {
    name: 'accentFillLight',
    labelKey: 'appearance.icons.accentFillLight',
    alternate: 'icon-accent-fill-light',
    background: null,
    chart: '#FFFFFF',
  },
  {
    name: 'accentFillDark',
    labelKey: 'appearance.icons.accentFillDark',
    alternate: 'icon-accent-fill-dark',
    background: null,
    chart: '#101010',
  },
];

export const appIconFor = (name: string): AppIconOption =>
  APP_ICONS.find((icon) => icon.name === name) ?? APP_ICONS[0]!;
