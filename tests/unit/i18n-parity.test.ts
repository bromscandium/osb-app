import { describe, expect, it } from 'bun:test';

import en from '@/lib/i18n/locales/en.json';
import ua from '@/lib/i18n/locales/ua.json';

const flatten = (source: unknown, prefix = ''): string[] => {
  if (typeof source !== 'object' || source === null) return [prefix];

  return Object.entries(source as Record<string, unknown>).flatMap(
    ([key, value]) => flatten(value, prefix ? `${prefix}.${key}` : key),
  );
};

const enKeys = flatten(en).sort();
const uaKeys = flatten(ua).sort();

describe('locale parity', () => {
  it('defines the same keys in both locales', () => {
    expect(uaKeys).toEqual(enKeys);
  });

  it('leaves no empty strings', () => {
    const values = (source: unknown): string[] =>
      typeof source === 'string'
        ? [source]
        : typeof source === 'object' && source !== null
          ? Object.values(source).flatMap(values)
          : [];

    for (const value of [...values(en), ...values(ua)]) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('keeps interpolation placeholders identical across locales', () => {
    const placeholders = (source: unknown, path: string): Set<string> => {
      const raw = path
        .split('.')
        .reduce<unknown>(
          (value, part) =>
            typeof value === 'object' && value !== null
              ? (value as Record<string, unknown>)[part]
              : undefined,
          source,
        );

      if (typeof raw !== 'string') return new Set();
      return new Set(raw.match(/\{\{[^}]+\}\}/g) ?? []);
    };

    for (const key of enKeys) {
      expect([...placeholders(ua, key)].sort()).toEqual(
        [...placeholders(en, key)].sort(),
      );
    }
  });
});
