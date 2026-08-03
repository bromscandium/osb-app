export const accentNames = [
  'teal',
  'indigo',
  'amber',
  'rose',
  'forest',
] as const;
export type AccentName = (typeof accentNames)[number];

export const saturationLevels = ['vivid', 'normal', 'muted'] as const;
export type SaturationLevel = (typeof saturationLevels)[number];

export const surfaceModes = ['tinted', 'monochrome'] as const;
export type SurfaceMode = (typeof surfaceModes)[number];

export const colorVisionModes = [
  'default',
  'deuteranopia',
  'protanopia',
  'tritanopia',
] as const;
export type ColorVisionMode = (typeof colorVisionModes)[number];

export const SATURATION_FACTOR: Record<SaturationLevel, number> = {
  vivid: 1.15,
  normal: 1,
  muted: 0.6,
};

interface AccentPair {
  primary: string;
  accent: string;
}

export const ACCENTS: Record<
  AccentName,
  { light: AccentPair; dark: AccentPair }
> = {
  teal: {
    light: { primary: '#0F766E', accent: '#14B8A6' },
    dark: { primary: '#14B8A6', accent: '#28CBBA' },
  },
  indigo: {
    light: { primary: '#4338CA', accent: '#6366F1' },
    dark: { primary: '#6366F1', accent: '#818CF8' },
  },
  amber: {
    light: { primary: '#B45309', accent: '#F59E0B' },
    dark: { primary: '#F59E0B', accent: '#FBBF24' },
  },
  rose: {
    light: { primary: '#BE123C', accent: '#F43F5E' },
    dark: { primary: '#F43F5E', accent: '#FB7185' },
  },
  forest: {
    light: { primary: '#166534', accent: '#22C55E' },
    dark: { primary: '#22C55E', accent: '#4ADE80' },
  },
};

interface SemanticTriad {
  income: string;
  expense: string;
  transfer: string;
}

// Non-default modes use the Okabe-Ito palette, which stays distinguishable
// under the common forms of colour vision deficiency. Red and green are
// replaced rather than merely darkened, because darkening does not help.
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
};
