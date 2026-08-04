import { describe, expect, it } from 'bun:test';

import {
  colorForName,
  ENTITY_COLORS,
  isEntityColor,
} from '@/features/appearance/entity-colors';
import {
  ACCOUNT_ICON_NAMES,
  asIconName,
  CATEGORY_ICON_NAMES,
  ICON_NAMES,
  isIconName,
} from '@/components/icons/names';

describe('entity colours', () => {
  it('are all valid hex values', () => {
    for (const color of ENTITY_COLORS) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('contains no duplicates', () => {
    expect(new Set(ENTITY_COLORS).size).toBe(ENTITY_COLORS.length);
  });

  it('recognises its own colours and rejects anything else', () => {
    expect(isEntityColor(ENTITY_COLORS[0] ?? null)).toBe(true);
    expect(isEntityColor('#123456')).toBe(false);
    expect(isEntityColor(null)).toBe(false);
  });
});

describe('colorForName', () => {
  it('always returns a colour from the set', () => {
    for (const name of ['Cash', 'Mono black', 'Кава', '', '🙂']) {
      expect(ENTITY_COLORS).toContain(colorForName(name));
    }
  });

  it('is stable for the same name', () => {
    expect(colorForName('Groceries')).toBe(colorForName('Groceries'));
  });

  it('spreads different names across the set rather than collapsing', () => {
    const names = [
      'Cash',
      'Bank',
      'Savings',
      'Coffee',
      'Rent',
      'Fuel',
      'Salary',
      'Gifts',
    ];

    expect(new Set(names.map(colorForName)).size).toBeGreaterThan(1);
  });
});

// The registry imports lucide, and therefore React Native, so it is not
// imported here. That names and components stay in step is enforced at compile
// time by `satisfies Record<IconName, LucideIcon>` on the registry itself.
describe('icon catalogue', () => {
  it('contains no duplicate names', () => {
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);
  });

  it('offers account and category icons drawn from the catalogue', () => {
    for (const name of [...ACCOUNT_ICON_NAMES, ...CATEGORY_ICON_NAMES]) {
      expect(ICON_NAMES).toContain(name);
    }
  });

  it('offers a usable number of choices for each', () => {
    expect(ACCOUNT_ICON_NAMES.length).toBeGreaterThanOrEqual(8);
    expect(CATEGORY_ICON_NAMES.length).toBeGreaterThanOrEqual(16);
  });

  it('narrows a stored value instead of trusting it', () => {
    expect(isIconName('Wallet')).toBe(true);
    expect(isIconName('NotAnIcon')).toBe(false);

    expect(asIconName('Wallet')).toBe('Wallet');
    expect(asIconName('NotAnIcon')).toBeNull();
    expect(asIconName(null)).toBeNull();
  });
});
