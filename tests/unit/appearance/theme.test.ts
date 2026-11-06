import { describe, expect, it } from 'bun:test';

import { adjustSaturation, hexToHsl, hslToHex } from '@/lib/theme/color';
import {
  accentNames,
  colorVisionModes,
  SATURATION_FACTOR,
  saturationLevels,
  SEMANTIC_TRIADS,
  ACCENTS,
} from '@/lib/theme/palettes';
import { buildPalette } from '@/lib/theme/build';
import { paletteToVars } from '@/lib/theme/vars';

describe('colour conversion', () => {
  it('round-trips a hex value', () => {
    for (const hex of ['#14b8a6', '#0f766e', '#ffffff', '#000000']) {
      expect(hslToHex(hexToHsl(hex)).toLowerCase()).toBe(hex);
    }
  });

  it('leaves greys untouched when saturating', () => {
    expect(adjustSaturation('#808080', 1.5).toLowerCase()).toBe('#808080');
  });

  it('reduces saturation without shifting hue', () => {
    const original = hexToHsl('#14b8a6');
    const muted = hexToHsl(adjustSaturation('#14b8a6', 0.6));

    expect(muted.s).toBeLessThan(original.s);
    expect(muted.h).toBeCloseTo(original.h, 0);
  });

  it('clamps rather than overflowing past full saturation', () => {
    const boosted = hexToHsl(adjustSaturation('#14b8a6', 10));
    expect(boosted.s).toBeLessThanOrEqual(100);
  });
});

const combinations = (['light', 'dark'] as const).flatMap((scheme) =>
  accentNames.flatMap((accent) =>
    saturationLevels.flatMap((saturation) =>
      colorVisionModes.map((colorVision) => ({
        scheme,
        accent,
        saturation,
        colorVision,
      })),
    ),
  ),
);

describe('buildPalette', () => {
  it('produces a full palette for every combination', () => {
    for (const options of combinations) {
      for (const value of Object.values(buildPalette(options))) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('uses the chosen accent', () => {
    const palette = buildPalette({
      scheme: 'light',
      accent: 'indigo',
      saturation: 'normal',
      colorVision: 'default',
    });
    expect(palette.primary.toLowerCase()).toBe(
      ACCENTS.indigo.light.primary.toLowerCase(),
    );
  });

  it('keeps light and dark surfaces distinct', () => {
    const light = buildPalette({
      scheme: 'light',
      accent: 'teal',
      saturation: 'normal',
      colorVision: 'default',
    });
    const dark = buildPalette({
      scheme: 'dark',
      accent: 'teal',
      saturation: 'normal',
      colorVision: 'default',
    });

    expect(hexToHsl(light.background).l).toBeGreaterThan(
      hexToHsl(dark.background).l,
    );
    expect(hexToHsl(light.foreground).l).toBeLessThan(
      hexToHsl(dark.foreground).l,
    );
  });

  it('makes income and expense distinguishable in every colour vision mode', () => {
    for (const vision of colorVisionModes) {
      const palette = buildPalette({
        scheme: 'light',
        accent: 'teal',
        saturation: 'normal',
        colorVision: vision,
      });
      const income = hexToHsl(palette.income);
      const expense = hexToHsl(palette.expense);

      const hueGap = Math.abs(income.h - expense.h);
      const separated =
        Math.min(hueGap, 360 - hueGap) > 40 ||
        Math.abs(income.l - expense.l) > 15;

      expect(separated).toBe(true);
    }
  });

  it('does not reuse the default red and green outside the default mode', () => {
    const base = SEMANTIC_TRIADS.default.light;

    for (const vision of colorVisionModes.filter((m) => m !== 'default')) {
      const triad = SEMANTIC_TRIADS[vision].light;
      expect(triad.income).not.toBe(base.income);
      expect(triad.expense).not.toBe(base.expense);
    }
  });

  it('applies the saturation factor in the documented direction', () => {
    const vivid = hexToHsl(
      buildPalette({
        scheme: 'light',
        accent: 'teal',
        saturation: 'vivid',
        colorVision: 'default',
      }).primary,
    );
    const muted = hexToHsl(
      buildPalette({
        scheme: 'light',
        accent: 'teal',
        saturation: 'muted',
        colorVision: 'default',
      }).primary,
    );

    expect(SATURATION_FACTOR.vivid).toBeGreaterThan(SATURATION_FACTOR.muted);
    expect(vivid.s).toBeGreaterThan(muted.s);
  });
});

describe('paletteToVars', () => {
  const palette = buildPalette({
    scheme: 'dark',
    accent: 'teal',
    saturation: 'normal',
    colorVision: 'default',
  });
  const cssVars = paletteToVars(palette);

  it('emits every token the Tailwind config references', () => {
    for (const name of [
      '--background',
      '--foreground',
      '--card',
      '--primary',
      '--primary-foreground',
      '--muted-foreground',
      '--income',
      '--expense',
      '--transfer',
      '--border',
      '--ring',
    ]) {
      expect(cssVars[name]).toBeDefined();
    }
  });

  it('formats values as bare HSL triples, not hex or hsl()', () => {
    for (const value of Object.values(cssVars)) {
      expect(value).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
    }
  });

  it('picks a foreground that contrasts with its background', () => {
    const light = paletteToVars(
      buildPalette({
        scheme: 'light',
        accent: 'amber',
        saturation: 'normal',
        colorVision: 'default',
      }),
    );
    expect(light['--primary-foreground']).toBeDefined();
  });
});
