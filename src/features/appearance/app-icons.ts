import type { TranslationKey } from '@/lib/i18n/keys';

export const appIconNames = [
  'default',
  'inverted',
  'accentOnDark',
  'accentOnLight',
  'accentFillDark',
  'accentFillLight',
] as const;

export type AppIconName = (typeof appIconNames)[number];

export interface AppIconOption {
  name: AppIconName;
  labelKey: TranslationKey;
  /** The name the native side knows it by; null restores the built-in icon. */
  alternate: string | null;
  /** null means the palette's accent. */
  background: string | null;
  chart: string | null;
}

export const ICON_DARK = '#0A0A0A';
export const ICON_LIGHT = '#FFFFFF';

export const APP_ICONS: AppIconOption[] = [
  {
    name: 'default',
    labelKey: 'appearance.icons.default',
    alternate: null,
    background: ICON_DARK,
    chart: ICON_LIGHT,
  },
  {
    name: 'inverted',
    labelKey: 'appearance.icons.inverted',
    alternate: 'icon-inverted',
    background: ICON_LIGHT,
    chart: ICON_DARK,
  },
  {
    name: 'accentOnDark',
    labelKey: 'appearance.icons.accentOnDark',
    alternate: 'icon-accent-on-dark',
    background: ICON_DARK,
    chart: null,
  },
  {
    name: 'accentOnLight',
    labelKey: 'appearance.icons.accentOnLight',
    alternate: 'icon-accent-on-light',
    background: ICON_LIGHT,
    chart: null,
  },
  {
    name: 'accentFillDark',
    labelKey: 'appearance.icons.accentFillDark',
    alternate: 'icon-accent-fill-dark',
    background: null,
    chart: ICON_DARK,
  },
  {
    name: 'accentFillLight',
    labelKey: 'appearance.icons.accentFillLight',
    alternate: 'icon-accent-fill-light',
    background: null,
    chart: ICON_LIGHT,
  },
];

export const appIconFor = (name: string): AppIconOption =>
  APP_ICONS.find((icon) => icon.name === name) ?? APP_ICONS[0]!;
