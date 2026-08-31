import { describe, expect, it } from 'bun:test';

import {
  backOutcome,
  CONFIRM_WINDOW_MS,
} from '@/features/navigation/domain/leaving';

const now = 1_000_000;

const state = (over: Partial<Parameters<typeof backOutcome>[0]> = {}) =>
  backOutcome({
    drawerOpen: false,
    atHome: true,
    warnedAt: null,
    now,
    ...over,
  });

describe('what back means', () => {
  it('shuts the menu before anything else, wherever it was opened from', () => {
    expect(state({ drawerOpen: true })).toBe('closeDrawer');
    expect(state({ drawerOpen: true, atHome: false })).toBe('closeDrawer');
  });

  it('never opens the menu, because back means back', () => {
    const reached = [
      state(),
      state({ atHome: false }),
      state({ drawerOpen: true }),
      state({ warnedAt: now - 100 }),
    ];

    expect(reached).not.toContain('openDrawer');
  });

  it('goes up to the home page from anywhere else', () => {
    expect(state({ atHome: false })).toBe('goHome');
  });

  it('warns once at home, then leaves', () => {
    expect(state()).toBe('warn');
    expect(state({ warnedAt: now - 1_000 })).toBe('leave');
  });

  it('warns again once the window has passed', () => {
    expect(state({ warnedAt: now - CONFIRM_WINDOW_MS - 1 })).toBe('warn');
  });

  it('does not carry a warning into a page that is not home', () => {
    expect(state({ atHome: false, warnedAt: now - 100 })).toBe('goHome');
  });
});
