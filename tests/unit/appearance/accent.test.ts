import { describe, expect, it } from 'bun:test';

import { hexToHsl } from '@/lib/theme/color';
import {
  accentPairFor,
  buildPalette,
  customAccentPair,
} from '@/lib/theme/build';
import {
  accentNames,
  ACCENTS,
  customHues,
  CUSTOM_HUE_STEPS,
  DEFAULT_CUSTOM_HUE,
  normaliseHue,
} from '@/lib/theme/palettes';

describe('accent catalogue', () => {
  it('offers a named colour for every entry except custom', () => {
    for (const name of accentNames) {
      if (name === 'custom') continue;
      expect(ACCENTS[name]).toBeDefined();
    }
  });

  it('includes a custom entry', () => {
    expect(accentNames).toContain('custom');
  });

  it('gives every named accent a light and a dark pair', () => {
    for (const pair of Object.values(ACCENTS)) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(pair[scheme].primary).toMatch(/^#[0-9a-f]{6}$/i);
        expect(pair[scheme].accent).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('keeps the dark variant lighter than the light one, for contrast', () => {
    for (const pair of Object.values(ACCENTS)) {
      expect(hexToHsl(pair.dark.primary).l).toBeGreaterThan(
        hexToHsl(pair.light.primary).l,
      );
    }
  });
});

describe('normaliseHue', () => {
  it('wraps around the wheel in both directions', () => {
    expect(normaliseHue(0)).toBe(0);
    expect(normaliseHue(360)).toBe(0);
    expect(normaliseHue(400)).toBe(40);
    expect(normaliseHue(-30)).toBe(330);
  });
});

describe('customAccentPair', () => {
  it('produces a colour at the hue it was given', () => {
    for (const hue of [0, 90, 200, 355]) {
      expect(hexToHsl(customAccentPair(hue, 'light').primary).h).toBeCloseTo(
        hue,
        0,
      );
    }
  });

  it('is lighter in the dark scheme', () => {
    expect(hexToHsl(customAccentPair(200, 'dark').primary).l).toBeGreaterThan(
      hexToHsl(customAccentPair(200, 'light').primary).l,
    );
  });

  it('offers evenly spaced hues to choose from', () => {
    const hues = customHues();

    expect(hues).toHaveLength(CUSTOM_HUE_STEPS);
    expect(hues[0]).toBe(0);
    expect(hues[1]).toBeCloseTo(360 / CUSTOM_HUE_STEPS, 6);
  });
});

describe('accentPairFor', () => {
  it('reads a named accent from the catalogue', () => {
    expect(accentPairFor('indigo', 'light')).toEqual(ACCENTS.indigo.light);
  });

  it('generates the custom accent from the hue', () => {
    expect(accentPairFor('custom', 'light', { hue: 120 })).toEqual(
      customAccentPair(120, 'light'),
    );
  });

  it('falls back to the default hue when none is given', () => {
    expect(accentPairFor('custom', 'dark')).toEqual(
      customAccentPair(DEFAULT_CUSTOM_HUE, 'dark'),
    );
  });
});

describe('buildPalette with a custom accent', () => {
  it('drives the surfaces from the custom hue', () => {
    const warm = buildPalette({
      scheme: 'dark',
      accent: 'custom',
      saturation: 'normal',
      colorVision: 'default',
      surfaceMode: 'tinted',
      custom: { hue: 30 },
    });
    const cool = buildPalette({
      scheme: 'dark',
      accent: 'custom',
      saturation: 'normal',
      colorVision: 'default',
      surfaceMode: 'tinted',
      custom: { hue: 210 },
    });

    expect(hexToHsl(warm.background).h).not.toBeCloseTo(
      hexToHsl(cool.background).h,
      0,
    );
  });

  it('ignores the hue in monochrome, which is the point of it', () => {
    const a = buildPalette({
      scheme: 'dark',
      accent: 'custom',
      saturation: 'normal',
      colorVision: 'default',
      surfaceMode: 'monochrome',
      custom: { hue: 30 },
    });
    const b = buildPalette({
      scheme: 'dark',
      accent: 'custom',
      saturation: 'normal',
      colorVision: 'default',
      surfaceMode: 'monochrome',
      custom: { hue: 210 },
    });

    expect(a.background).toBe(b.background);
    expect(a.card).toBe(b.card);
    expect(a.primary).not.toBe(b.primary);
  });

  it('produces a valid palette for every named accent', () => {
    for (const name of accentNames) {
      const palette = buildPalette({
        scheme: 'light',
        accent: name,
        saturation: 'normal',
        colorVision: 'default',
      });

      for (const value of Object.values(palette)) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });
});
