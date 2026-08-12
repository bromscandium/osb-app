import { describe, expect, it } from 'bun:test';

import {
  batchSize,
  chunk,
  MAX_BOUND_PARAMETERS,
} from '@/features/data/domain/batching';

describe('batchSize', () => {
  it('keeps a statement under the parameter ceiling', () => {
    for (const columns of [1, 5, 24, 60, 500]) {
      expect(batchSize(columns) * columns).toBeLessThanOrEqual(
        MAX_BOUND_PARAMETERS,
      );
    }
  });

  it('never returns a batch of nothing, however wide the row', () => {
    expect(batchSize(10_000)).toBe(1);
    expect(batchSize(0)).toBeGreaterThan(0);
  });

  it('does not exceed the ceiling for narrow rows', () => {
    expect(batchSize(2)).toBe(100);
  });
});

describe('chunk', () => {
  it('covers every row exactly once', () => {
    const rows = Array.from({ length: 250 }, (_, at) => at);
    const batches = chunk(rows, 100);

    expect(batches).toHaveLength(3);
    expect(batches.flat()).toEqual(rows);
  });

  it('returns nothing for nothing', () => {
    expect(chunk([], 100)).toEqual([]);
  });

  it('terminates even when asked for an impossible size', () => {
    expect(chunk([1, 2, 3], 0)).toHaveLength(3);
  });
});
