import { describe, expect, it } from 'bun:test';

import { clockOf } from '@/features/ai/domain/clock';

describe('clockOf', () => {
  it('writes the hour and the minute of a stamp', () => {
    const shown = clockOf('2026-08-19T09:05:00.000Z', 'en-GB');

    expect(shown).toMatch(/\d{2}[:.]\d{2}/);
  });

  it('says nothing about a stamp it cannot read', () => {
    expect(clockOf('soon', 'en-GB')).toBe('');
  });
});
