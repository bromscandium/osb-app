import { describe, expect, it } from 'bun:test';

import {
  backOutcome,
  CONFIRM_WINDOW_MS,
} from '@/features/navigation/domain/leaving';

const now = 1_000_000;

describe('backOutcome', () => {
  it('opens the menu from a page', () => {
    expect(backOutcome({ drawerOpen: false, warnedAt: null, now })).toBe(
      'openDrawer',
    );
  });

  it('warns once from the menu', () => {
    expect(backOutcome({ drawerOpen: true, warnedAt: null, now })).toBe('warn');
  });

  it('leaves on a second press inside the window', () => {
    expect(backOutcome({ drawerOpen: true, warnedAt: now - 1_000, now })).toBe(
      'leave',
    );
  });

  it('warns again once the window has passed', () => {
    expect(
      backOutcome({
        drawerOpen: true,
        warnedAt: now - CONFIRM_WINDOW_MS - 1,
        now,
      }),
    ).toBe('warn');
  });

  it('forgets the warning once the menu closes', () => {
    expect(backOutcome({ drawerOpen: false, warnedAt: now - 100, now })).toBe(
      'openDrawer',
    );
  });
});
