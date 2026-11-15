import { describe, expect, it } from 'bun:test';

import { typeTint } from '@/features/transactions/domain/type-chips';

const palette = {
  expense: '#e',
  income: '#i',
  transfer: '#t',
  primary: '#p',
};

describe('typeTint', () => {
  it('paints each kind in its own colour', () => {
    expect(typeTint('expense', palette)).toBe('#e');
    expect(typeTint('income', palette)).toBe('#i');
    expect(typeTint('transfer', palette)).toBe('#t');
  });

  it('falls back to the primary colour for bookkeeping kinds', () => {
    expect(typeTint('opening', palette)).toBe('#p');
    expect(typeTint('correction', palette)).toBe('#p');
  });
});
