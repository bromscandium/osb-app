import { describe, expect, it } from 'bun:test';

import {
  backOutcome,
  type BackState,
} from '@/features/navigation/domain/leaving';

const state = (over: Partial<BackState> = {}): BackState => ({
  canPop: false,
  atHome: false,
  ...over,
});

describe('what back does', () => {
  it('closes a pushed page before anything else', () => {
    expect(backOutcome(state({ canPop: true }))).toBe('pop');
    expect(backOutcome(state({ canPop: true, atHome: true }))).toBe('pop');
  });

  it('returns to the dashboard from another node', () => {
    expect(backOutcome(state())).toBe('goHome');
  });

  it('leaves the app from the dashboard itself', () => {
    expect(backOutcome(state({ atHome: true }))).toBe('leave');
  });
});
