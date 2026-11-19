export const FONT_SIZES = {
  title: 30,
  heading: 20,
  subheading: 16,
  body: 16,
  label: 14,
  caption: 12,
} as const;

export const LINE_HEIGHT_RATIO = 1.35;

const FONT_FAMILIES: Record<string, string> = { ios: 'Fixel Text' };

const FONT_FAMILY = 'Fixel';

export const fontFamilyFor = (os: string): string =>
  FONT_FAMILIES[os] ?? FONT_FAMILY;

export type TextVariant = keyof typeof FONT_SIZES;

export const FONT_SCALE_MIN = 0.85;
export const FONT_SCALE_MAX = 1.4;
export const FONT_SCALE_STEP = 0.05;

export const clampFontScale = (value: number): number =>
  Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, value));

export const scaledFont = (variant: TextVariant, scale: number, os = '') => ({
  fontFamily: fontFamilyFor(os),
  fontSize: FONT_SIZES[variant] * scale,
  lineHeight: FONT_SIZES[variant] * scale * LINE_HEIGHT_RATIO,
});
