import type { TranslationKey } from '@/lib/i18n/keys';

const ACTIVITY = 'MainActivity';
const PLAIN = 'IconDefault';

export const appIconNames = [
  'default',
  'inverted',
  'blueBarsDark',
  'blueBarsLight',
  'blueFillDark',
  'blueFillLight',
  'yellowBarsDark',
  'yellowBarsLight',
  'yellowFillDark',
  'yellowFillLight',
  'greenBarsDark',
  'greenBarsLight',
  'greenFillDark',
  'greenFillLight',
  'redBarsDark',
  'redBarsLight',
  'redFillDark',
  'redFillLight',
] as const;

export type AppIconName = (typeof appIconNames)[number];

export interface AppIconOption {
  name: AppIconName;
  labelKey: TranslationKey;
  alternate: string | null;
  background: string;
  chart: string;
}

export const APP_ICONS: AppIconOption[] = [
  {
    name: 'default',
    labelKey: 'appearance.icons.default',
    alternate: null,
    background: '#0A0A0A',
    chart: '#FFFFFF',
  },
  {
    name: 'inverted',
    labelKey: 'appearance.icons.inverted',
    alternate: 'IconInverted',
    background: '#FFFFFF',
    chart: '#0A0A0A',
  },
  {
    name: 'blueBarsDark',
    labelKey: 'appearance.icons.blueBarsDark',
    alternate: 'IconBlueBarsDark',
    background: '#0A0A0A',
    chart: '#3B82F6',
  },
  {
    name: 'blueBarsLight',
    labelKey: 'appearance.icons.blueBarsLight',
    alternate: 'IconBlueBarsLight',
    background: '#FFFFFF',
    chart: '#3B82F6',
  },
  {
    name: 'blueFillDark',
    labelKey: 'appearance.icons.blueFillDark',
    alternate: 'IconBlueFillDark',
    background: '#3B82F6',
    chart: '#0A0A0A',
  },
  {
    name: 'blueFillLight',
    labelKey: 'appearance.icons.blueFillLight',
    alternate: 'IconBlueFillLight',
    background: '#3B82F6',
    chart: '#FFFFFF',
  },
  {
    name: 'yellowBarsDark',
    labelKey: 'appearance.icons.yellowBarsDark',
    alternate: 'IconYellowBarsDark',
    background: '#0A0A0A',
    chart: '#FACC15',
  },
  {
    name: 'yellowBarsLight',
    labelKey: 'appearance.icons.yellowBarsLight',
    alternate: 'IconYellowBarsLight',
    background: '#FFFFFF',
    chart: '#FACC15',
  },
  {
    name: 'yellowFillDark',
    labelKey: 'appearance.icons.yellowFillDark',
    alternate: 'IconYellowFillDark',
    background: '#FACC15',
    chart: '#0A0A0A',
  },
  {
    name: 'yellowFillLight',
    labelKey: 'appearance.icons.yellowFillLight',
    alternate: 'IconYellowFillLight',
    background: '#FACC15',
    chart: '#FFFFFF',
  },
  {
    name: 'greenBarsDark',
    labelKey: 'appearance.icons.greenBarsDark',
    alternate: 'IconGreenBarsDark',
    background: '#0A0A0A',
    chart: '#22C55E',
  },
  {
    name: 'greenBarsLight',
    labelKey: 'appearance.icons.greenBarsLight',
    alternate: 'IconGreenBarsLight',
    background: '#FFFFFF',
    chart: '#22C55E',
  },
  {
    name: 'greenFillDark',
    labelKey: 'appearance.icons.greenFillDark',
    alternate: 'IconGreenFillDark',
    background: '#22C55E',
    chart: '#0A0A0A',
  },
  {
    name: 'greenFillLight',
    labelKey: 'appearance.icons.greenFillLight',
    alternate: 'IconGreenFillLight',
    background: '#22C55E',
    chart: '#FFFFFF',
  },
  {
    name: 'redBarsDark',
    labelKey: 'appearance.icons.redBarsDark',
    alternate: 'IconRedBarsDark',
    background: '#0A0A0A',
    chart: '#EF4444',
  },
  {
    name: 'redBarsLight',
    labelKey: 'appearance.icons.redBarsLight',
    alternate: 'IconRedBarsLight',
    background: '#FFFFFF',
    chart: '#EF4444',
  },
  {
    name: 'redFillDark',
    labelKey: 'appearance.icons.redFillDark',
    alternate: 'IconRedFillDark',
    background: '#EF4444',
    chart: '#0A0A0A',
  },
  {
    name: 'redFillLight',
    labelKey: 'appearance.icons.redFillLight',
    alternate: 'IconRedFillLight',
    background: '#EF4444',
    chart: '#FFFFFF',
  },
];

export const appIconFor = (name: string): AppIconOption =>
  APP_ICONS.find((icon) => icon.name === name) ?? APP_ICONS[0]!;

export const aliasFor = (name: string): string =>
  `${ACTIVITY}${appIconFor(name).alternate ?? PLAIN}`;
