import { describe, expect, it } from 'bun:test';

import {
  centredScroll,
  chipLayout,
  hiddenEdges,
} from '@/features/navigation/domain/chip-layout';

describe('chipLayout', () => {
  it('shares the width equally when every label fits', () => {
    expect(chipLayout([40, 60, 50], 300)).toEqual({
      fits: true,
      widths: [100, 100, 100],
      offsets: [0, 100, 200],
      total: 300,
    });
  });

  it('keeps each label whole and scrolls when they do not fit', () => {
    expect(chipLayout([120, 90, 150], 300)).toEqual({
      fits: false,
      widths: [120, 90, 150],
      offsets: [0, 120, 210],
      total: 360,
    });
  });
});

describe('centredScroll', () => {
  const layout = chipLayout([100, 100, 100, 100, 100], 300);

  it('stays at the start for the first tab', () => {
    expect(centredScroll(layout, 0, 300)).toBe(0);
  });

  it('centres a middle tab', () => {
    expect(centredScroll(layout, 2, 300)).toBe(100);
  });

  it('stops at the far end for the last tab', () => {
    expect(centredScroll(layout, 4, 300)).toBe(200);
  });
});

describe('hiddenEdges', () => {
  it('shades only the end at the start', () => {
    expect(hiddenEdges(0, 500, 300)).toEqual({ start: false, end: true });
  });

  it('shades both sides in the middle', () => {
    expect(hiddenEdges(100, 500, 300)).toEqual({ start: true, end: true });
  });

  it('shades only the start at the end', () => {
    expect(hiddenEdges(200, 500, 300)).toEqual({ start: true, end: false });
  });

  it('shades nothing when everything fits', () => {
    expect(hiddenEdges(0, 300, 300)).toEqual({ start: false, end: false });
  });
});
