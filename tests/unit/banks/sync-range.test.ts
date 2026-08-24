import { describe, expect, it } from 'bun:test';

import { rangeSince, SYNC_OVERLAP_MS } from '@/features/banks/domain/range';

const now = new Date('2026-08-24T12:00:00.000Z');

describe('rangeSince', () => {
  it('starts at the last sync, less the overlap', () => {
    const range = rangeSince(now, '2026-08-24T11:30:00.000Z');

    expect(range.from).toBe(
      new Date(
        Date.parse('2026-08-24T11:30:00.000Z') - SYNC_OVERLAP_MS,
      ).toISOString(),
    );
    expect(range.to).toBe(now.toISOString());
  });

  it('pulls no history when the connection has never synced', () => {
    const range = rangeSince(now, null);
    const span = Date.parse(range.to) - Date.parse(range.from);

    expect(span).toBe(SYNC_OVERLAP_MS);
  });

  it('pulls no history when the stamp is unreadable', () => {
    const range = rangeSince(now, 'yesterday');
    const span = Date.parse(range.to) - Date.parse(range.from);

    expect(span).toBe(SYNC_OVERLAP_MS);
  });

  it('never opens a month-wide window on its own', () => {
    const range = rangeSince(now, '2026-08-24T11:59:00.000Z');
    const span = Date.parse(range.to) - Date.parse(range.from);

    expect(span).toBeLessThan(86_400_000);
  });

  it('keeps the window forward-facing when the stamp is in the future', () => {
    const range = rangeSince(now, '2026-08-25T00:00:00.000Z');

    expect(Date.parse(range.from)).toBeLessThan(Date.parse(range.to));
  });
});
