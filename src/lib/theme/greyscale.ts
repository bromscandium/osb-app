import type { SurfaceMode } from './palettes';

export const ANDROID_RENDER_EFFECT = 31;

export interface GreyscaleStyle {
  filter: [{ grayscale: 1 }];
}

export const greyscaleStyle = (
  mode: SurfaceMode,
  supported: boolean,
): GreyscaleStyle | null =>
  mode === 'monochrome' && supported ? { filter: [{ grayscale: 1 }] } : null;
