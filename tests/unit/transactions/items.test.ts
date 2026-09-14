import { describe, expect, it } from 'bun:test';

import {
  asItems,
  itemAdded,
  itemDropped,
  itemsIn,
  typingIn,
} from '@/features/transactions/domain/items';

describe('a purchase written as one line', () => {
  it('shows everything before the last comma as settled items', () => {
    expect(itemsIn('water, tomatoes, coffee')).toEqual(['water', 'tomatoes']);
    expect(typingIn('water, tomatoes, coffee')).toBe('coffee');
  });

  it('holds no items until the first comma', () => {
    expect(itemsIn('water')).toEqual([]);
    expect(typingIn('water')).toBe('water');
  });

  it('settles the word the moment a comma is typed', () => {
    const typed = asItems(itemsIn('water'), 'water,');

    expect(itemsIn(typed)).toEqual(['water']);
    expect(typingIn(typed)).toBe('');
  });

  it('settles the word when the button is pressed', () => {
    expect(itemAdded('water, tomatoes')).toBe('water, tomatoes, ');
    expect(itemsIn(itemAdded('water, tomatoes'))).toEqual([
      'water',
      'tomatoes',
    ]);
  });

  it('drops the item that was tapped and keeps the rest', () => {
    expect(itemsIn(itemDropped('water, tomatoes, coffee', 0))).toEqual([
      'tomatoes',
    ]);
    expect(typingIn(itemDropped('water, tomatoes, coffee', 0))).toBe('coffee');
  });

  it('leaves a line that was typed with commas by hand untouched', () => {
    const held = 'water, tomatoes';

    expect(asItems(itemsIn(held), typingIn(held))).toBe(held);
  });

  it('forgives stray spacing around a comma', () => {
    expect(itemsIn('water ,  tomatoes , coffee')).toEqual([
      'water',
      'tomatoes',
    ]);
  });

  it('keeps no empty item when commas are doubled', () => {
    expect(itemsIn('water,, coffee')).toEqual(['water']);
  });
});
