import { describe, expect, it } from 'bun:test';

import {
  amountOf,
  correctionDraft,
  deltaFor,
  isWorthWriting,
  targetFor,
} from '@/features/accounts/domain/correction';

describe('a correction', () => {
  it('opens on the balance it is correcting', () => {
    const draft = correctionDraft('a', 'UAH', 1240.5);

    expect(draft.target).toBe('1240.5');
    expect(draft.delta).toBe('');
  });

  it('turns a wanted balance into the difference', () => {
    expect(deltaFor('1500', 1240.5)).toBe('259.5');
  });

  it('turns a difference into the balance it lands on', () => {
    expect(targetFor('259.5', 1240.5)).toBe('1500');
  });

  it('reads a difference that is owed, not held', () => {
    expect(deltaFor('1000', 1240.5)).toBe('-240.5');
  });

  it('lets the calculator do the arithmetic', () => {
    expect(deltaFor('1200+300', 1240.5)).toBe('259.5');
    expect(amountOf('(50+30)*0.9')).toBe(72);
  });

  it('says nothing when the field is empty', () => {
    expect(deltaFor('', 1240.5)).toBeNull();
    expect(targetFor('  ', 1240.5)).toBeNull();
  });

  it('says nothing when the field is nonsense', () => {
    expect(amountOf('abc')).toBeNull();
  });

  it('refuses to write a correction that changes nothing', () => {
    const draft = correctionDraft('a', 'UAH', 1240.5);

    expect(isWorthWriting(draft)).toBe(false);
    expect(
      isWorthWriting({ ...draft, delta: deltaFor('1240.5', 1240.5) ?? '' }),
    ).toBe(false);
  });

  it('writes one that does', () => {
    const draft = correctionDraft('a', 'UAH', 1240.5);

    expect(isWorthWriting({ ...draft, delta: '0.01' })).toBe(true);
    expect(isWorthWriting({ ...draft, delta: '-0.01' })).toBe(true);
  });

  it('round-trips through both fields', () => {
    const base = 812.34;
    const delta = deltaFor('999.99', base);
    expect(delta).not.toBeNull();
    expect(targetFor(delta ?? '', base)).toBe('999.99');
  });
});
