import type { ColorVisionMode } from './palettes';

export const ANDROID_RENDER_EFFECT = 31;

export interface GreyscaleStyle {
  filter: [{ grayscale: 1 }];
}

export const greyscaleStyle = (
  mode: ColorVisionMode,
  supported: boolean,
): GreyscaleStyle | null =>
  mode === 'achromatopsia' && supported ? { filter: [{ grayscale: 1 }] } : null;
