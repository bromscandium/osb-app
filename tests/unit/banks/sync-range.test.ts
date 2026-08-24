import { describe, expect, it } from 'bun:test';

import {
  LONGEST_WINDOW_MS,
  newestOf,
  rangeSince,
} from '@/features/banks/domain/range';

const now = new Date('2026-08-24T12:00:00.000Z');

describe('rangeSince', () => {
  it('resumes exactly where the last transaction left off', () => {
    const range = rangeSince(now, '2026-08-24T11:30:00.000Z');

    expect(range.from).toBe('2026-08-24T11:30:00.000Z');
    expect(range.to).toBe(now.toISOString());
  });

  it('asks for nothing when the connection has never synced', () => {
    const range = rangeSince(now, null);

    expect(range.from).toBe(range.to);
  });

  it('asks for nothing when the stamp is unreadable', () => {
    const range = rangeSince(now, 'yesterday');

    expect(range.from).toBe(range.to);
  });

  it('never opens a window the bank would refuse in one request', () => {
    const range = rangeSince(now, '2020-01-01T00:00:00.000Z');
    const span = Date.parse(range.to) - Date.parse(range.from);

    expect(span).toBe(LONGEST_WINDOW_MS);
  });

  it('keeps the window forward-facing when the stamp is in the future', () => {
    const range = rangeSince(now, '2026-08-25T00:00:00.000Z');

    expect(Date.parse(range.from)).toBeLessThanOrEqual(Date.parse(range.to));
  });
});

describe('newestOf', () => {
  it('finds the latest of several', () => {
    expect(
      newestOf([
        '2026-08-24T09:00:00.000Z',
        '2026-08-24T11:45:00.000Z',
        '2026-08-24T10:30:00.000Z',
      ]),
    ).toBe('2026-08-24T11:45:00.000Z');
  });

  it('leaves the stamp alone when nothing arrived', () => {
    expect(newestOf([])).toBeNull();
  });

  it('ignores what it cannot read', () => {
    expect(newestOf(['not a date', '2026-08-24T09:00:00.000Z'])).toBe(
      '2026-08-24T09:00:00.000Z',
    );
  });

  it('leaves the stamp alone when it can read none of them', () => {
    expect(newestOf(['not a date', ''])).toBeNull();
  });

  it('carries the window forward without a gap', () => {
    const newest = newestOf(['2026-08-24T11:45:00.000Z']);
    const next = rangeSince(now, newest);

    expect(next.from).toBe('2026-08-24T11:45:00.000Z');
  });
});
