import { describe, expect, it } from 'bun:test';

import { isStale, STALE_AFTER_MS } from '@/features/ai/domain/chat';

const at = (iso: string) => new Date(iso);

describe('when the chat clears itself', () => {
  it('leaves a conversation that was used just now', () => {
    expect(
      isStale('2026-08-15T10:00:00.000Z', at('2026-08-15T10:00:01.000Z')),
    ).toBe(false);
  });

  it('holds on right up to the day', () => {
    const lastAt = '2026-08-14T10:00:00.000Z';
    const now = new Date(Date.parse(lastAt) + STALE_AFTER_MS);

    expect(isStale(lastAt, now)).toBe(false);
  });

  it('lets go a moment past it', () => {
    const lastAt = '2026-08-14T10:00:00.000Z';
    const now = new Date(Date.parse(lastAt) + STALE_AFTER_MS + 1);

    expect(isStale(lastAt, now)).toBe(true);
  });

  it('has nothing to clear when nothing was ever said', () => {
    expect(isStale(null, at('2026-08-15T10:00:00.000Z'))).toBe(false);
  });
});
