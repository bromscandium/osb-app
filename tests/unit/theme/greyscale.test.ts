import { describe, expect, it } from 'bun:test';

import { greyscaleStyle } from '@/lib/theme/greyscale';

describe('the greyscale filter', () => {
  it('drains the colour when the surface is monochrome', () => {
    expect(greyscaleStyle('monochrome', true)).toEqual({
      filter: [{ grayscale: 1 }],
    });
  });

  it('leaves a tinted surface alone', () => {
    expect(greyscaleStyle('tinted', true)).toBeNull();
  });

  it('asks for nothing where the platform cannot draw it', () => {
    expect(greyscaleStyle('monochrome', false)).toBeNull();
  });
});
