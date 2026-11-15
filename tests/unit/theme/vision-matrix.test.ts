import { describe, expect, it } from 'bun:test';

import { visionMatrix } from '@/lib/theme/vision-matrix';

const apply = (matrix: number[], [r, g, b]: [number, number, number]) =>
  [0, 1, 2].map(
    (row) =>
      matrix[row * 5]! * r +
      matrix[row * 5 + 1]! * g +
      matrix[row * 5 + 2]! * b,
  );

describe('visionMatrix', () => {
  it('leaves the default palette alone', () => {
    expect(visionMatrix('default')).toBeNull();
  });

  it('is a full colour matrix for every other mode', () => {
    for (const mode of [
      'protanopia',
      'deuteranopia',
      'tritanopia',
      'achromatopsia',
    ] as const) {
      expect(visionMatrix(mode)).toHaveLength(20);
    }
  });

  it('turns everything grey for achromatopsia', () => {
    const [r, g, b] = apply(visionMatrix('achromatopsia')!, [255, 0, 0]);

    expect(r).toBeCloseTo(g!);
    expect(g).toBeCloseTo(b!);
  });

  it('keeps white white and black black', () => {
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia'] as const) {
      const white = apply(visionMatrix(mode)!, [1, 1, 1]);

      for (const channel of white) expect(channel).toBeCloseTo(1, 1);
      expect(apply(visionMatrix(mode)!, [0, 0, 0])).toEqual([0, 0, 0]);
    }
  });

  it('pulls red and green apart for a red-green mode', () => {
    const matrix = visionMatrix('deuteranopia')!;
    const red = apply(matrix, [1, 0, 0]);
    const green = apply(matrix, [0, 1, 0]);

    expect(red[2]).not.toBeCloseTo(green[2]!, 1);
  });
});
