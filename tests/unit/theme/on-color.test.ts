import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

import { buildPalette } from '@/lib/theme/build';
import {
  accentNames,
  colorVisionModes,
  saturationLevels,
} from '@/lib/theme/palettes';

describe('the colour drawn on a filled swatch', () => {
  it('is a token in every scheme', () => {
    for (const scheme of ['light', 'dark'] as const) {
      expect(
        buildPalette({
          scheme,
          accent: accentNames[0],
          saturation: saturationLevels[0],
          colorVision: colorVisionModes[0],
        }).onColor,
      ).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('is read from the theme by the toast and the colour picker', () => {
    for (const path of [
      'src/components/overlays/Toast.tsx',
      'src/components/fields/ColorField.tsx',
    ]) {
      expect(readFileSync(path, 'utf8')).not.toMatch(/#[0-9A-F]{6}/i);
    }
  });
});
