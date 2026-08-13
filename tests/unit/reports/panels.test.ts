import { describe, expect, it } from 'bun:test';

import { shareOf, widestOf } from '@/features/reports/domain/panels';
import { toMicros } from '@/lib/money';

describe('widestOf', () => {
  it('measures against the largest entry, sign aside', () => {
    expect(widestOf([{ total: toMicros(-30) }, { total: toMicros(10) }])).toBe(
      Number(toMicros(30)),
    );
  });

  it('never divides by nothing', () => {
    expect(widestOf([])).toBe(1);
    expect(widestOf([{ total: toMicros(0) }])).toBe(1);
  });
});

describe('shareOf', () => {
  it('gives the largest entry the whole bar', () => {
    const entries = [{ total: toMicros(-30) }, { total: toMicros(-15) }];
    const widest = widestOf(entries);

    expect(shareOf(entries[0]!, widest)).toBe(1);
    expect(shareOf(entries[1]!, widest)).toBe(0.5);
  });
});
