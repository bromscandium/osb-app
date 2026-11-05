import { describe, expect, it } from 'bun:test';

import { reasonFor } from '@/lib/errors';

describe('reasonFor', () => {
  it('takes the deepest non-blank message along the cause chain', () => {
    const root = new Error('  disk full  ');
    const middle = new Error('write failed', { cause: root });
    const top = new Error('save failed', { cause: middle });

    expect(reasonFor(top)).toBe('disk full');
  });

  it('keeps an outer message when the inner one is blank', () => {
    expect(reasonFor(new Error('outer', { cause: new Error('   ') }))).toBe(
      'outer',
    );
  });

  it('stops on a cause cycle', () => {
    const first = new Error('first');
    const second = new Error('second', { cause: first });
    first.cause = second;

    expect(reasonFor(first)).toBe('second');
  });

  it('reads a thrown string', () => {
    expect(reasonFor('  gone  ')).toBe('gone');
    expect(reasonFor('   ')).toBeNull();
  });

  it('has nothing to say about other values', () => {
    expect(reasonFor(42)).toBeNull();
    expect(reasonFor(new Error(''))).toBeNull();
  });
});
