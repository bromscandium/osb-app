import { describe, expect, it } from 'bun:test';

import { autoDrafting } from '@/features/notifications/domain/auto-draft-pref';

describe('autoDrafting', () => {
  it('is on until a person says otherwise', () => {
    expect(autoDrafting(null)).toBe(true);
    expect(autoDrafting('')).toBe(true);
  });

  it('is off when it was turned off', () => {
    expect(autoDrafting('false')).toBe(false);
  });

  it('is on when it was turned on', () => {
    expect(autoDrafting('true')).toBe(true);
  });
});
