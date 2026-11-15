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
  saturation = 70,
  lightness = scheme === 'light' ? 32 : 52,
): AccentPair => {
  const h = normaliseHue(hue);
  const s = Math.min(100, Math.max(0, saturation));
  const l = Math.min(92, Math.max(8, lightness));

  return {
    primary: hslToHex({ h, s, l }),
    accent: hslToHex({ h, s: Math.max(0, s - 4), l: Math.min(92, l + 13) }),
  };
};

interface CustomAccent {
  hue?: number;
  saturation?: number;
  lightness?: number;
}

export const accentPairFor = (
  accent: AccentName,
  scheme: ResolvedScheme,
  custom: CustomAccent = {},
): AccentPair =>
  accent === 'custom'
    ? customAccentPair(
        custom.hue ?? DEFAULT_CUSTOM_HUE,
        scheme,
        custom.saturation,
        custom.lightness,
      )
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
  shade: string;
  onColor: string;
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
    | 'shade'
    | 'onColor'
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

const ON_COLOR = '#FFFFFF';

const tinted = (hue: number, { s, l }: { s: number; l: number }): string =>
  hslToHex({ h: hue, s, l });

const ALERTS: Record<ResolvedScheme, { destructive: string; warning: string }> =
  {
    dark: { destructive: '#D45151', warning: '#FBBF24' },
    light: { destructive: '#C63333', warning: '#B45309' },
  };

const surfacesFor = (
  scheme: ResolvedScheme,
  surfaceMode: SurfaceMode,
  hue: number,
) => {
  if (surfaceMode === 'monochrome') return MONOCHROME[scheme];

  const recipe = RECIPES[scheme];

  return {
    background: tinted(hue, recipe.background),
    foreground: tinted(hue, recipe.foreground),
    card: tinted(hue, recipe.card),
    cardElevated: tinted(hue, recipe.cardElevated),
    border: tinted(hue, recipe.border),
    muted: tinted(hue, recipe.muted),
    mutedForeground: tinted(hue, recipe.mutedForeground),
  };
};

interface PaletteOptions {
  scheme: ResolvedScheme;
  accent: AccentName;
  saturation: SaturationLevel;
  colorVision: ColorVisionMode;
  surfaceMode?: SurfaceMode;
  custom?: CustomAccent;
  chosen?: Partial<Record<'income' | 'expense' | 'transfer', string>>;
}

export const buildPalette = ({
  scheme,
  accent,
  saturation,
  colorVision,
  surfaceMode = 'tinted',
  custom = {},
  chosen = {},
}: PaletteOptions): Palette => {
  const factor = SATURATION_FACTOR[saturation];
  const accentPair = accentPairFor(accent, scheme, custom);
  const triad = SEMANTIC_TRIADS[colorVision][scheme];
  const hue = hexToHsl(accentPair.accent).h;

  const surfaces = surfacesFor(scheme, surfaceMode, hue);
  const achromatic = colorVision === 'achromatopsia';
  const base = achromatic ? MONOCHROME[scheme] : surfaces;

  const shade = (color: string): string =>
    adjustSaturation(color, achromatic ? 0 : factor);

  return {
    ...base,
    destructive: shade(ALERTS[scheme].destructive),
    warning: shade(ALERTS[scheme].warning),
    primary: shade(accentPair.primary),
    accent: shade(accentPair.accent),
    income: chosen.income ?? shade(triad.income),
    expense: chosen.expense ?? shade(triad.expense),
    transfer: chosen.transfer ?? shade(triad.transfer),
    shade: scheme === 'dark' ? '#000000' : base.foreground,
    onColor: ON_COLOR,
  };
};
