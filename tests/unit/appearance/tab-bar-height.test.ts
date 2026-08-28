import { describe, expect, it } from 'bun:test';

import { TAB_BAR_CONTENT_HEIGHT, tabBarHeight } from '@/config/layout';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';

const line = FONT_SIZES.caption * LINE_HEIGHT_RATIO;

describe('how tall the tab bar has to be', () => {
  it('keeps its usual height at the usual text size', () => {
    expect(tabBarHeight(1, line)).toBe(TAB_BAR_CONTENT_HEIGHT);
  });

  it('grows once the label no longer fits', () => {
    expect(tabBarHeight(1.4, line)).toBeGreaterThan(TAB_BAR_CONTENT_HEIGHT);
  });

  it('never shrinks below it, however small the text', () => {
    expect(tabBarHeight(0.85, line)).toBe(TAB_BAR_CONTENT_HEIGHT);
  });

  it('rises with the scale rather than in steps', () => {
    expect(tabBarHeight(1.4, line)).toBeGreaterThan(tabBarHeight(1.2, line));
  });
});
