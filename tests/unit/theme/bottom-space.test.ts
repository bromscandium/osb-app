import { describe, expect, it } from 'bun:test';

import {
  bottomPadding,
  hasNavigationBar,
  NAVIGATION_BAR_INSET,
} from '@/lib/layout/bottom-space';

describe('hasNavigationBar', () => {
  it('reads a three button bar from the room it takes', () => {
    expect(hasNavigationBar(48)).toBe(true);
    expect(hasNavigationBar(NAVIGATION_BAR_INSET)).toBe(true);
  });

  it('reads gesture navigation from the sliver it leaves', () => {
    expect(hasNavigationBar(0)).toBe(false);
    expect(hasNavigationBar(16)).toBe(false);
    expect(hasNavigationBar(24)).toBe(false);
  });
});

describe('bottomPadding', () => {
  it('lets the bar be the breathing room when there is a bar', () => {
    expect(bottomPadding(48, 16)).toBe(48);
  });

  it('adds the breathing room itself when there is none', () => {
    expect(bottomPadding(0, 16)).toBe(16);
    expect(bottomPadding(24, 16)).toBe(40);
  });
});
