import { describe, expect, it } from 'bun:test';

import {
  choosing,
  isChosen,
  toggled,
  withAll,
} from '@/features/transactions/domain/selection';

describe('toggled', () => {
  it('adds what was not there', () => {
    expect(toggled([], 'a')).toEqual(['a']);
    expect(toggled(['a'], 'b')).toEqual(['a', 'b']);
  });

  it('removes what was', () => {
    expect(toggled(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('leaves the original alone', () => {
    const chosen = ['a'];
    toggled(chosen, 'b');

    expect(chosen).toEqual(['a']);
  });
});

describe('choosing', () => {
  it('is the difference between browsing and choosing', () => {
    expect(choosing([])).toBe(false);
    expect(choosing(['a'])).toBe(true);
  });
});

describe('isChosen', () => {
  it('answers for one row', () => {
    expect(isChosen(['a', 'b'], 'b')).toBe(true);
    expect(isChosen(['a'], 'b')).toBe(false);
  });
});

describe('withAll', () => {
  it('takes everything when something is missing', () => {
    expect(withAll(['a'], ['a', 'b'])).toEqual(['a', 'b']);
    expect(withAll([], ['a', 'b'])).toEqual(['a', 'b']);
  });

  it('lets everything go when everything was taken', () => {
    expect(withAll(['a', 'b'], ['a', 'b'])).toEqual([]);
  });
});
