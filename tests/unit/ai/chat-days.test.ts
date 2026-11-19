import { describe, expect, it } from 'bun:test';

import { dayStarts, type ChatMessage } from '@/features/ai/domain/chat';

const said = (id: string, at?: string): ChatMessage => ({
  id,
  from: 'you',
  text: id,
  ...(at ? { at } : {}),
});

describe('chat day dividers', () => {
  it('marks the first message of every day', () => {
    const starts = dayStarts([
      said('a', '2026-11-18T09:00:00'),
      said('b', '2026-11-18T10:00:00'),
      said('c'),
      said('d', '2026-11-19T08:00:00'),
    ]);

    expect([...starts.keys()]).toEqual(['a', 'd']);
    expect(starts.get('d')).toBe('2026-11-19');
  });
});
