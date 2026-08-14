import { describe, expect, it } from 'bun:test';

import {
  asScreenshotPolicy,
  capturesAllowed,
} from '@/features/security/domain/policy';

describe('asScreenshotPolicy', () => {
  it('takes only what it wrote', () => {
    expect(asScreenshotPolicy('allow')).toBe('allow');
    expect(asScreenshotPolicy('block')).toBe('block');
  });

  it('falls back to deciding for itself', () => {
    expect(asScreenshotPolicy(null)).toBe('auto');
    expect(asScreenshotPolicy(undefined)).toBe('auto');
    expect(asScreenshotPolicy('yes please')).toBe('auto');
  });
});

describe('capturesAllowed', () => {
  it('hides the app once a lock guards it', () => {
    expect(capturesAllowed('auto', true)).toBe(false);
    expect(capturesAllowed('auto', false)).toBe(true);
  });

  it('lets a chosen answer beat the lock in either direction', () => {
    expect(capturesAllowed('allow', true)).toBe(true);
    expect(capturesAllowed('block', false)).toBe(false);
  });
});
