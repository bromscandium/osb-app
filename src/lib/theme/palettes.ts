export const accentNames = [
  'teal',
  'emerald',
  'forest',
  'sky',
  'indigo',
  'violet',
  'rose',
  'crimson',
  'amber',
  'orange',
  'slate',
  'graphite',
  'system',
  'custom',
] as const;
export type AccentName = (typeof accentNames)[number];

export const CUSTOM_ACCENT: AccentName = 'custom';

export const surfaceModes = ['tinted', 'monochrome'] as const;
export type SurfaceMode = (typeof surfaceModes)[number];

export const saturationLevels = ['vivid', 'normal', 'muted'] as const;
export type SaturationLevel = (typeof saturationLevels)[number];

export const colorVisionModes = [
  'default',
  'deuteranopia',
  'protanopia',
  'tritanopia',
  'achromatopsia',
] as const;
export type ColorVisionMode = (typeof colorVisionModes)[number];

export const SATURATION_FACTOR: Record<SaturationLevel, number> = {
  vivid: 1.15,
  normal: 1,
  muted: 0.6,
};

export interface AccentPair {
  primary: string;
  accent: string;
}

export const ACCENTS: Record<
  Exclude<AccentName, 'custom'>,
  { light: AccentPair; dark: AccentPair }
> = {
  teal: {
    light: { primary: '#0F766E', accent: '#14B8A6' },
    dark: { primary: '#14B8A6', accent: '#28CBBA' },
  },
  emerald: {
    light: { primary: '#047857', accent: '#10B981' },
    dark: { primary: '#10B981', accent: '#34D399' },
  },
  forest: {
    light: { primary: '#166534', accent: '#22C55E' },
    dark: { primary: '#22C55E', accent: '#4ADE80' },
  },
  sky: {
    light: { primary: '#0369A1', accent: '#0EA5E9' },
    dark: { primary: '#0EA5E9', accent: '#38BDF8' },
  },
  indigo: {
    light: { primary: '#4338CA', accent: '#6366F1' },
    dark: { primary: '#6366F1', accent: '#818CF8' },
  },
  violet: {
    light: { primary: '#6D28D9', accent: '#8B5CF6' },
    dark: { primary: '#8B5CF6', accent: '#A78BFA' },
  },
  rose: {
    light: { primary: '#BE123C', accent: '#F43F5E' },
    dark: { primary: '#F43F5E', accent: '#FB7185' },
  },
  crimson: {
    light: { primary: '#9F1239', accent: '#E11D48' },
    dark: { primary: '#E11D48', accent: '#FB7185' },
  },
  amber: {
    light: { primary: '#B45309', accent: '#F59E0B' },
    dark: { primary: '#F59E0B', accent: '#FBBF24' },
  },
  orange: {
    light: { primary: '#C2410C', accent: '#F97316' },
    dark: { primary: '#F97316', accent: '#FB923C' },
  },
  slate: {
    light: { primary: '#334155', accent: '#64748B' },
    dark: { primary: '#94A3B8', accent: '#CBD5E1' },
  },
  graphite: {
    light: { primary: '#2B2B2B', accent: '#6E6E6E' },
    dark: { primary: '#E4E4E4', accent: '#A8A8A8' },
  },
  system: {
    light: { primary: '#00668B', accent: '#4C9EC4' },
    dark: { primary: '#7FD0F5', accent: '#A8E0FA' },
  },
};

interface SemanticTriad {
  income: string;
  expense: string;
  transfer: string;
}

export const SEMANTIC_TRIADS: Record<
  ColorVisionMode,
  { light: SemanticTriad; dark: SemanticTriad }
> = {
  default: {
    light: { income: '#249A63', expense: '#C63333', transfer: '#3A70C4' },
    dark: { income: '#39B87B', expense: '#D45151', transfer: '#5B92E5' },
  },
  deuteranopia: {
    light: { income: '#0072B2', expense: '#D55E00', transfer: '#7A5FA8' },
    dark: { income: '#56B4E9', expense: '#E69F00', transfer: '#B39DDB' },
  },
  protanopia: {
    light: { income: '#0072B2', expense: '#E69F00', transfer: '#7A5FA8' },
    dark: { income: '#56B4E9', expense: '#F0B429', transfer: '#B39DDB' },
  },
  tritanopia: {
    light: { income: '#009E73', expense: '#CC79A7', transfer: '#0072B2' },
    dark: { income: '#3DBF9B', expense: '#E39BC4', transfer: '#56B4E9' },
  },
  achromatopsia: {
    light: { income: '#1F1F1F', expense: '#707070', transfer: '#454545' },
    dark: { income: '#F2F2F2', expense: '#9A9A9A', transfer: '#C9C9C9' },
  },
};

export const CUSTOM_HUE_STEPS = 24;
export const DEFAULT_CUSTOM_HUE = 200;

export const customHues = (): number[] =>
  Array.from(
    { length: CUSTOM_HUE_STEPS },
    (_, index) => (index * 360) / CUSTOM_HUE_STEPS,
  );

export const normaliseHue = (hue: number): number => ((hue % 360) + 360) % 360;
