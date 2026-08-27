import { describe, expect, it } from 'bun:test';

import { greyscaleStyle } from '@/lib/theme/greyscale';

describe('the greyscale filter', () => {
  it('drains the colour for achromatopsia', () => {
    expect(greyscaleStyle('achromatopsia', true)).toEqual({
      filter: [{ grayscale: 1 }],
    });
  });

  it('leaves every other colour vision mode alone', () => {
    expect(greyscaleStyle('default', true)).toBeNull();
    expect(greyscaleStyle('deuteranopia', true)).toBeNull();
    expect(greyscaleStyle('protanopia', true)).toBeNull();
    expect(greyscaleStyle('tritanopia', true)).toBeNull();
  });

  it('asks for nothing where the platform cannot draw it', () => {
    expect(greyscaleStyle('achromatopsia', false)).toBeNull();
  });
});
