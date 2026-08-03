import { adjustSaturation } from './color';
import {
  ACCENTS,
  SATURATION_FACTOR,
  SEMANTIC_TRIADS,
  type AccentName,
  type ColorVisionMode,
  type SaturationLevel,
} from './palettes';

export const SURFACES = {
  light: {
    background: '#FFFFFF',
    foreground: '#131F1E',
    card: '#FFFFFF',
    cardElevated: '#F6F9F8',
    border: '#DDE5E4',
    muted: '#F2F5F5',
    mutedForeground: '#61706E',
    destructive: '#C63333',
  },
  dark: {
    background: '#0C1817',
    foreground: '#F0F6F5',
    card: '#111F1E',
    cardElevated: '#172A28',
    border: '#2A3B3A',
    muted: '#1A2C2A',
    mutedForeground: '#9BAFAC',
    destructive: '#D45151',
  },
} as const;

export type ResolvedScheme = keyof typeof SURFACES;

export interface Palette {
  background: string;
  foreground: string;
  card: string;
  cardElevated: string;
  border: string;
  muted: string;
  mutedForeground: string;
  destructive: string;
  primary: string;
  accent: string;
  income: string;
  expense: string;
  transfer: string;
}

export type ThemeColor = keyof Palette;

export const buildPalette = (
  scheme: ResolvedScheme,
  accent: AccentName,
  saturation: SaturationLevel,
  colorVision: ColorVisionMode,
): Palette => {
  const factor = SATURATION_FACTOR[saturation];
  const surfaces = SURFACES[scheme];
  const accentPair = ACCENTS[accent][scheme];
  const triad = SEMANTIC_TRIADS[colorVision][scheme];

  return {
    ...surfaces,
    destructive: adjustSaturation(surfaces.destructive, factor),
    primary: adjustSaturation(accentPair.primary, factor),
    accent: adjustSaturation(accentPair.accent, factor),
    income: adjustSaturation(triad.income, factor),
    expense: adjustSaturation(triad.expense, factor),
    transfer: adjustSaturation(triad.transfer, factor),
  };
};
