import { describe, expect, it } from 'bun:test';

import { blankState } from '@/features/transactions/domain/item-entry';

const entry = (held: string[], typing = '', canAdd = false) => ({
  held,
  typing,
  canAdd,
});

describe('blankState', () => {
  it('shows the blank row while there are no items yet', () => {
    expect(blankState(entry([]), false, false).shown).toBe(true);
  });

  it('hides an idle blank row under items already added', () => {
    expect(blankState(entry(['Milk']), false, false)).toEqual({
      shown: false,
      addLocked: false,
    });
  });

  it('shows it while typing, focused or just opened', () => {
    expect(blankState(entry(['Milk'], 'Br', true), false, false).shown).toBe(
      true,
    );
    expect(blankState(entry(['Milk']), true, false).shown).toBe(true);
    expect(blankState(entry(['Milk']), false, true).shown).toBe(true);
  });

  it('locks Add only while an empty blank row is already showing', () => {
    expect(blankState(entry(['Milk']), true, false).addLocked).toBe(true);
  });
});
