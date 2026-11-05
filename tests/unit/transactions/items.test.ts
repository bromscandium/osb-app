import { describe, expect, it } from 'bun:test';

import {
  allItemsIn,
  asItems,
  itemAdded,
  itemChanged,
  itemDropped,
  itemsIn,
  safeName,
  tidyItems,
  typingIn,
} from '@/features/transactions/domain/items';
import { pricesReshaped } from '@/features/transactions/domain/item-prices';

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

  it('reads every piece as an item when the line is shown', () => {
    expect(allItemsIn('water, tomatoes, coffee')).toEqual([
      'water',
      'tomatoes',
      'coffee',
    ]);
    expect(allItemsIn('')).toEqual([]);
  });

  it('rewrites the row that was edited and leaves the rest', () => {
    const held = itemChanged('water, tomatoes, coffee', 1, 'bread');

    expect(itemsIn(held)).toEqual(['water', 'bread']);
    expect(typingIn(held)).toBe('coffee');
  });

  it('splits a row in two when a comma is typed inside it', () => {
    const held = itemChanged('water, tomatoes, coffee', 0, 'water, salt');

    expect(itemsIn(held)).toEqual(['water', 'salt', 'tomatoes']);
  });

  it('drops a row that was emptied', () => {
    expect(itemsIn(itemChanged('water, tomatoes, coffee', 0, ''))).toEqual([
      'tomatoes',
    ]);
  });
});

describe('a line on its way into the ledger', () => {
  it('drops the comma left hanging at the end', () => {
    expect(tidyItems('water, coffee, ')).toBe('water, coffee');
    expect(tidyItems('water,')).toBe('water');
  });

  it('tidies the spacing and the doubled commas with it', () => {
    expect(tidyItems('water ,,  coffee ')).toBe('water, coffee');
  });

  it('leaves a clean line exactly as it was', () => {
    expect(tidyItems('water, coffee')).toBe('water, coffee');
    expect(tidyItems('')).toBe('');
  });
});

describe('a name that carries a comma', () => {
  it('is folded into one piece before it joins the line', () => {
    expect(safeName('Milk, 1L')).toBe('Milk 1L');
    expect(safeName('  SILPO,  Kyiv ')).toBe('SILPO Kyiv');
    expect(allItemsIn([safeName('Milk, 1L'), 'Bread'].join(', '))).toEqual([
      'Milk 1L',
      'Bread',
    ]);
  });
});

describe('prices when a row is retyped', () => {
  it('follow the item they belong to', () => {
    expect(pricesReshaped(['1.50', '2.50', ''], 0, 0)).toEqual(['2.50', '']);
    expect(pricesReshaped(['1.50', '2.50', ''], 0, 1)).toEqual([
      '1.50',
      '2.50',
      '',
    ]);
    expect(pricesReshaped(['1.50', '2.50', ''], 0, 2)).toEqual([
      '1.50',
      '',
      '2.50',
      '',
    ]);
  });
});
