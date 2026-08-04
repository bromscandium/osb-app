import type { TranslationKey } from '@/lib/i18n/keys';

export const appIconNames = [
  'default',
  'inverted',
  'teal',
  'amber',
  'indigo',
  'rose',
] as const;

export type AppIconName = (typeof appIconNames)[number];

export interface AppIconOption {
  name: AppIconName;
  labelKey: TranslationKey;
  /** The alias the native side knows it by; null restores the built-in icon. */
  alternate: string | null;
  background: string;
  chart: string;
}

const DARK = '#0A0A0A';
const LIGHT = '#FFFFFF';

export const APP_ICONS: AppIconOption[] = [
  {
    name: 'default',
    labelKey: 'appearance.icons.default',
    alternate: null,
    background: DARK,
    chart: LIGHT,
  },
  {
    name: 'inverted',
    labelKey: 'appearance.icons.inverted',
    alternate: 'IconInverted',
    background: LIGHT,
    chart: DARK,
  },
  {
    name: 'teal',
    labelKey: 'appearance.icons.teal',
    alternate: 'IconTeal',
    background: DARK,
    chart: '#2DD4BF',
  },
  {
    name: 'amber',
    labelKey: 'appearance.icons.amber',
    alternate: 'IconAmber',
    background: DARK,
    chart: '#FBBF24',
  },
  {
    name: 'indigo',
    labelKey: 'appearance.icons.indigo',
    alternate: 'IconIndigo',
    background: DARK,
    chart: '#818CF8',
  },
  {
    name: 'rose',
    labelKey: 'appearance.icons.rose',
    alternate: 'IconRose',
    background: DARK,
    chart: '#FB7185',
  },
];

export const appIconFor = (name: string): AppIconOption =>
  APP_ICONS.find((icon) => icon.name === name) ?? APP_ICONS[0]!;
