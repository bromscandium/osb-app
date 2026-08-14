import { describe, expect, it } from 'bun:test';

import {
  arcPath,
  barsIn,
  pathThrough,
  pointsIn,
  scaleOf,
  slicesOf,
} from '@/features/reports/domain/geometry';

const box = { width: 300, height: 100 };

describe('scale', () => {
  it('puts the largest at the top and zero at the bottom', () => {
    const scale = scaleOf([0, 50, 100]);

    expect(scale(100)).toBe(1);
    expect(scale(0)).toBe(0);
    expect(scale(50)).toBeCloseTo(0.5, 5);
  });

  it('makes room for negatives below zero', () => {
    const scale = scaleOf([-100, 100]);

    expect(scale(0)).toBeCloseTo(0.5, 5);
    expect(scale(-100)).toBe(0);
  });

  it('lifts equal values to the top rather than flattening them', () => {
    expect(scaleOf([5, 5, 5])(5)).toBe(1);
  });

  it('does not divide by a range of nothing', () => {
    expect(scaleOf([0, 0])(0)).toBe(0);
    expect(scaleOf([])(0)).toBe(0);
  });
});

describe('bars', () => {
  it('draws one per value, spread across the width', () => {
    const bars = barsIn([10, 20, 30], box);

    expect(bars).toHaveLength(3);
    expect(bars[0]?.x).toBeLessThan(bars[1]?.x ?? 0);
    expect(bars[2]?.x).toBeLessThan(box.width);
  });

  it('grows the tallest to the full height', () => {
    const bars = barsIn([10, 100], box);

    expect(bars[1]?.height).toBeCloseTo(100, 0);
    expect(bars[1]?.y).toBeCloseTo(0, 0);
  });

  it('hangs a negative below the zero line', () => {
    const bars = barsIn([100, -100], box);

    expect(bars[0]?.y).toBeCloseTo(0, 0);
    expect(bars[1]?.y).toBeCloseTo(50, 0);
  });

  it('never draws a bar of no height at all', () => {
    expect(barsIn([0, 0], box).every((bar) => bar.height >= 1)).toBe(true);
  });

  it('has nothing to draw for nothing', () => {
    expect(barsIn([], box)).toEqual([]);
  });
});

describe('a line', () => {
  it('starts at the left and ends at the right', () => {
    const points = pointsIn([1, 2, 3], box);

    expect(points[0]?.x).toBe(0);
    expect(points[2]?.x).toBe(box.width);
  });

  it('centres a single point rather than pinning it to a corner', () => {
    const [point] = pointsIn([42], box);

    expect(point).toEqual({ x: 150, y: 50 });
  });

  it('writes a path that moves once and draws after', () => {
    const path = pathThrough(pointsIn([1, 2], box));

    expect(path.startsWith('M')).toBe(true);
    expect(path.split('L')).toHaveLength(2);
  });

  it('has no path without points', () => {
    expect(pathThrough([])).toBe('');
  });
});

describe('a ring', () => {
  it('divides the circle by share', () => {
    const slices = slicesOf([25, 75]);

    expect(slices[0]?.share).toBeCloseTo(0.25, 5);
    expect(slices[1]?.share).toBeCloseTo(0.75, 5);
  });

  it('closes the full circle', () => {
    const slices = slicesOf([1, 1, 1]);
    const swept = slices.reduce(
      (total, slice) => total + (slice.end - slice.start),
      0,
    );

    expect(swept).toBeCloseTo(Math.PI * 2, 5);
  });

  it('reads a negative by its size, since spending is negative', () => {
    expect(slicesOf([-30, -10])[0]?.share).toBeCloseTo(0.75, 5);
  });

  it('has no ring to draw for nothing', () => {
    expect(slicesOf([])).toEqual([]);
    expect(slicesOf([0, 0])).toEqual([]);
  });

  it('draws an arc that closes back on itself', () => {
    const [slice] = slicesOf([1, 1]);
    const path = arcPath(slice!, 50, 12);

    expect(path.startsWith('M')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path).toContain('A50 50');
    expect(path).toContain('A38 38');
  });
});

describe('a ring of one', () => {
  it('draws a whole circle as two half turns, which SVG will render', () => {
    const [slice] = slicesOf([-50]);
    const path = arcPath(slice!, 50, 12);

    expect(path.split('A50 50')).toHaveLength(3);
    expect(path.split('A38 38')).toHaveLength(3);
  });

  it('still draws a partial slice as one arc', () => {
    const [slice] = slicesOf([-25, -75]);

    expect(arcPath(slice!, 50, 12).split('A50 50')).toHaveLength(2);
  });
});
