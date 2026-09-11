import { describe, expect, it } from 'bun:test';

import { backOutcome } from '@/features/navigation/domain/leaving';

describe('what back does once nothing is left to pop', () => {
  it('opens the sidebar when it is closed', () => {
    expect(backOutcome({ drawerOpen: false })).toBe('openDrawer');
  });

  it('leaves the app when the sidebar is already open', () => {
    expect(backOutcome({ drawerOpen: true })).toBe('leave');
  });
});
