import { describe, expect, it } from 'bun:test';

import {
  backOutcome,
  type BackState,
} from '@/features/navigation/domain/leaving';

const state = (over: Partial<BackState> = {}): BackState => ({
  drawerOpen: false,
  canGoBack: false,
  ...over,
});

describe('what back does', () => {
  it('pops a pushed page when the sidebar is shut', () => {
    expect(backOutcome(state({ canGoBack: true }))).toBe('pop');
  });

  it('opens the sidebar once nothing is left to pop', () => {
    expect(backOutcome(state())).toBe('openDrawer');
  });

  it('drops back to the dashboard when the sidebar sits over a page', () => {
    expect(backOutcome(state({ drawerOpen: true, canGoBack: true }))).toBe(
      'goHome',
    );
  });

  it('leaves when the sidebar sits over the dashboard', () => {
    expect(backOutcome(state({ drawerOpen: true }))).toBe('leave');
  });
});
