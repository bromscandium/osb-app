import { describe, expect, it } from 'bun:test';

import {
  asMoneyColor,
  chosenColors,
  emptyMoneyColors,
  isCustomised,
} from '@/features/appearance/domain/money-colors';
import { buildPalette } from '@/lib/theme/build';

describe('asMoneyColor', () => {
  it('takes a six digit hex and shouts it', () => {
    expect(asMoneyColor('#22c55e')).toBe('#22C55E');
  });

  it('refuses anything else', () => {
    expect(asMoneyColor('')).toBeNull();
    expect(asMoneyColor('green')).toBeNull();
    expect(asMoneyColor('#22c')).toBeNull();
    expect(asMoneyColor(null)).toBeNull();
    expect(asMoneyColor(undefined)).toBeNull();
  });
});

describe('chosenColors', () => {
  it('holds nothing while nothing was chosen', () => {
    expect(chosenColors(emptyMoneyColors())).toEqual({});
    expect(isCustomised(emptyMoneyColors())).toBe(false);
  });

  it('carries only what was chosen', () => {
    const colors = { ...emptyMoneyColors(), income: '#22C55E' };

    expect(chosenColors(colors)).toEqual({ income: '#22C55E' });
    expect(isCustomised(colors)).toBe(true);
  });
});

describe('a palette given a chosen colour', () => {
  const palette = (chosen = {}) =>
    buildPalette({
      scheme: 'dark',
      accent: 'teal',
      saturation: 'normal',
      colorVision: 'default',
      surfaceMode: 'tinted',
      chosen: chosen,
    });

  it('uses the chosen colour as it was chosen', () => {
    expect(palette({ income: '#22C55E' }).income).toBe('#22C55E');
  });

  it('leaves the others where they were', () => {
    const plain = palette();
    const changed = palette({ income: '#22C55E' });

    expect(changed.expense).toBe(plain.expense);
    expect(changed.transfer).toBe(plain.transfer);
  });

  it('keeps a chosen colour through a colour vision mode', () => {
    const chosen = buildPalette({
      scheme: 'dark',
      accent: 'teal',
      saturation: 'normal',
      colorVision: 'achromatopsia',
      surfaceMode: 'tinted',
      chosen: { expense: '#EF4444' },
    });

    expect(chosen.expense).toBe('#EF4444');
  });
});
