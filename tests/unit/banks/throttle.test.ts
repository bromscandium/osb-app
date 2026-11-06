import { describe, expect, it } from 'bun:test';

import { OPEN_SWEEP_GAP_MS, sweepDue } from '@/features/banks/domain/throttle';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('sweepDue', () => {
  it('sweeps when nothing ran, the mark is junk, or the gap has passed', () => {
    expect(sweepDue(null, NOW)).toBe(true);
    expect(sweepDue('junk', NOW)).toBe(true);
    expect(sweepDue(ago(OPEN_SWEEP_GAP_MS), NOW)).toBe(true);
  });

  it('holds off inside the gap', () => {
    expect(sweepDue(ago(OPEN_SWEEP_GAP_MS - 1), NOW)).toBe(false);
    expect(sweepDue(ago(0), NOW)).toBe(false);
  });
});
