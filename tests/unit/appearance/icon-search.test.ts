import { describe, expect, it } from 'bun:test';

import { ICON_GROUPS, groupedIcons } from '@/components/icons/groups';
import { iconsMatching, wordsFor } from '@/components/icons/keywords';
import {
  ACCOUNT_ICON_NAMES,
  type IconName,
  CATEGORY_ICON_NAMES,
  SUPERSEDED_ICON_NAMES,
  UI_ICON_NAMES,
  iconChoices,
  isIconName,
} from '@/components/icons/names';

const offered = iconChoices(CATEGORY_ICON_NAMES);

describe('what the picker offers', () => {
  it('never offers an interface icon as a category', () => {
    for (const name of UI_ICON_NAMES) expect(offered).not.toContain(name);
  });

  it('offers the currency marks, hryvnia among them', () => {
    expect(offered).toContain('currency-hryvnia');
  });

  it('counts a currency mark as a real icon name', () => {
    expect(isIconName('currency-hryvnia')).toBe(true);
  });

  it('keeps every offered icon inside a drawer', () => {
    const drawered = new Set(
      groupedIcons(offered).flatMap((group) => [...group.icons]),
    );

    for (const name of offered) expect(drawered.has(name)).toBe(true);
  });

  it('puts an account icon in front for accounts', () => {
    expect(iconChoices(ACCOUNT_ICON_NAMES)[0]).toBe(ACCOUNT_ICON_NAMES[0]);
  });
});

describe('searching for an icon', () => {
  it('finds food by what it is, not by its name', () => {
    expect(iconsMatching(offered, 'food')).toContain('UtensilsCrossed');
  });

  it('finds the hryvnia by its currency code', () => {
    expect(iconsMatching(offered, 'uah')).toContain('currency-hryvnia');
  });

  it('finds the hryvnia by name', () => {
    expect(iconsMatching(offered, 'hryvnia')).toContain('currency-hryvnia');
  });

  it('still finds an icon by its own name', () => {
    expect(iconsMatching(offered, 'wallet')).toContain('Wallet');
  });

  it('reads a name written as one word', () => {
    expect(iconsMatching(offered, 'shopping cart')).toContain('ShoppingCart');
  });

  it('narrows on every word given, not any of them', () => {
    const found = iconsMatching(offered, 'crypto exchange');

    expect(found).toContain('Binance');
    expect(found).not.toContain('Wallet');
  });

  it('gives everything back when nothing is asked', () => {
    expect(iconsMatching(offered, '   ')).toHaveLength(offered.length);
  });

  it('finds nothing rather than everything for nonsense', () => {
    expect(iconsMatching(offered, 'qwertyuiop')).toHaveLength(0);
  });

  it('describes every drawered icon with more than its own name', () => {
    const named = ICON_GROUPS.filter((group) => group.id !== 'currency')
      .flatMap((group) => [...group.icons])
      .filter((name) => wordsFor(name).trim().split(/\s+/).length < 2);

    expect(named).toEqual([]);
  });
});

describe('currency signs live in one drawer', () => {
  it('does not offer the lucide currency glyphs any more', () => {
    for (const name of SUPERSEDED_ICON_NAMES) {
      expect(offered).not.toContain(name);
    }
  });

  it('still draws one that somebody already chose', () => {
    for (const name of SUPERSEDED_ICON_NAMES) {
      expect(isIconName(name)).toBe(true);
    }
  });

  it('offers a currency mark for every glyph it retired', () => {
    for (const want of [
      'dollar',
      'euro',
      'pound',
      'yen',
      'rupee',
      'frank',
      'lira',
      'ruble',
      'peso',
      'riyal',
      'bitcoin',
    ]) {
      expect(offered).toContain(`currency-${want}` as IconName);
    }
  });

  it('leaves the money drawer about what you do with money', () => {
    const money = ICON_GROUPS.find((group) => group.id === 'money');

    expect(money?.icons).toContain('Wallet');
    expect(money?.icons).not.toContain('Euro');
  });
});
