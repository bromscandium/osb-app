import { adjustSaturation, hexToHsl, hslToHex } from './color';
import {
  ACCENTS,
  DEFAULT_CUSTOM_HUE,
  normaliseHue,
  SATURATION_FACTOR,
  SEMANTIC_TRIADS,
  type AccentName,
  type AccentPair,
  type ColorVisionMode,
  type SaturationLevel,
  type SurfaceMode,
} from './palettes';

export type ResolvedScheme = 'light' | 'dark';

export const customAccentPair = (
  hue: number,
  scheme: ResolvedScheme,
): AccentPair => {
  const h = normaliseHue(hue);

  return scheme === 'light'
    ? {
        primary: hslToHex({ h, s: 72, l: 32 }),
        accent: hslToHex({ h, s: 70, l: 45 }),
      }
    : {
        primary: hslToHex({ h, s: 68, l: 52 }),
        accent: hslToHex({ h, s: 66, l: 62 }),
      };
};

export const accentPairFor = (
  accent: AccentName,
  scheme: ResolvedScheme,
  customHue = DEFAULT_CUSTOM_HUE,
): AccentPair =>
  accent === 'custom'
    ? customAccentPair(customHue, scheme)
    : ACCENTS[accent][scheme];

export interface Palette {
  background: string;
  foreground: string;
  card: string;
  cardElevated: string;
  border: string;
  muted: string;
  mutedForeground: string;
  destructive: string;
  warning: string;
  primary: string;
  accent: string;
  income: string;
  expense: string;
  transfer: string;
}

export type ThemeColor = keyof Palette;

interface SurfaceRecipe {
  background: { s: number; l: number };
  card: { s: number; l: number };
  cardElevated: { s: number; l: number };
  border: { s: number; l: number };
  muted: { s: number; l: number };
  mutedForeground: { s: number; l: number };
  foreground: { s: number; l: number };
}

const RECIPES: Record<ResolvedScheme, SurfaceRecipe> = {
  light: {
    background: { s: 44, l: 97 },
    card: { s: 38, l: 100 },
    cardElevated: { s: 40, l: 94 },
    border: { s: 28, l: 86 },
    muted: { s: 34, l: 93 },
    mutedForeground: { s: 14, l: 42 },
    foreground: { s: 30, l: 10 },
  },
  dark: {
    background: { s: 14, l: 7 },
    card: { s: 13, l: 10 },
    cardElevated: { s: 12, l: 14 },
    border: { s: 10, l: 21 },
    muted: { s: 11, l: 15 },
    mutedForeground: { s: 7, l: 66 },
    foreground: { s: 14, l: 96 },
  },
};

const MONOCHROME: Record<
  ResolvedScheme,
  Omit<
    Palette,
    | 'primary'
    | 'accent'
    | 'income'
    | 'expense'
    | 'transfer'
    | 'destructive'
    | 'warning'
  >
> = {
  light: {
    background: '#FFFFFF',
    foreground: '#101010',
    card: '#FFFFFF',
    cardElevated: '#F4F4F4',
    border: '#E2E2E2',
    muted: '#F2F2F2',
    mutedForeground: '#6B6B6B',
  },
  dark: {
    background: '#000000',
    foreground: '#F5F5F5',
    card: '#0C0C0C',
    cardElevated: '#161616',
    border: '#282828',
    muted: '#141414',
    mutedForeground: '#9A9A9A',
  },
};

const tinted = (hue: number, { s, l }: { s: number; l: number }): string =>
  hslToHex({ h: hue, s, l });

export const buildPalette = (
  scheme: ResolvedScheme,
  accent: AccentName,
  saturation: SaturationLevel,
  colorVision: ColorVisionMode,
  surfaceMode: SurfaceMode = 'tinted',
  customHue = DEFAULT_CUSTOM_HUE,
): Palette => {
  const factor = SATURATION_FACTOR[saturation];
  const accentPair = accentPairFor(accent, scheme, customHue);
  const triad = SEMANTIC_TRIADS[colorVision][scheme];
  const hue = hexToHsl(accentPair.accent).h;

  const recipe = RECIPES[scheme];
  const surfaces =
    surfaceMode === 'monochrome'
      ? MONOCHROME[scheme]
      : {
          background: tinted(hue, recipe.background),
          foreground: tinted(hue, recipe.foreground),
          card: tinted(hue, recipe.card),
          cardElevated: tinted(hue, recipe.cardElevated),
          border: tinted(hue, recipe.border),
          muted: tinted(hue, recipe.muted),
          mutedForeground: tinted(hue, recipe.mutedForeground),
        };

  return {
    ...surfaces,
    destructive: adjustSaturation(
      scheme === 'dark' ? '#D45151' : '#C63333',
      factor,
    ),
    warning: adjustSaturation(
      scheme === 'dark' ? '#FBBF24' : '#B45309',
      factor,
    ),
    primary: adjustSaturation(accentPair.primary, factor),
    accent: adjustSaturation(accentPair.accent, factor),
    income: adjustSaturation(triad.income, factor),
    expense: adjustSaturation(triad.expense, factor),
    transfer: adjustSaturation(triad.transfer, factor),
  };
};
