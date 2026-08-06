import { describe, expect, it } from 'bun:test';

import { buildSettingsSections } from '@/features/settings/domain/sections';
import en from '@/lib/i18n/locales/en.json';
import ua from '@/lib/i18n/locales/ua.json';

const lookup = (source: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (value, part) =>
        typeof value === 'object' && value !== null
          ? (value as Record<string, unknown>)[part]
          : undefined,
      source,
    );

const sections = buildSettingsSections({ version: '1.0.0' });

describe('buildSettingsSections', () => {
  it('shows the version it was given', () => {
    const about = sections.find((section) => section.key === 'about');
    expect(about?.rows[0]?.value).toBe('1.0.0');
  });

  it('uses unique keys for sections and for rows within a section', () => {
    const sectionKeys = sections.map((section) => section.key);
    expect(new Set(sectionKeys).size).toBe(sectionKeys.length);

    for (const section of sections) {
      const rowKeys = section.rows.map((row) => row.key);
      expect(new Set(rowKeys).size).toBe(rowKeys.length);
    }
  });

  it('gives every row either a destination or a value, never neither', () => {
    for (const section of sections) {
      for (const row of section.rows) {
        expect(Boolean(row.href) || Boolean(row.value)).toBe(true);
      }
    }
  });

  it('resolves every label and title key in both locales', () => {
    const keys = sections.flatMap((section) => [
      section.titleKey,
      ...(section.hintKey ? [section.hintKey] : []),
      ...section.rows.map((row) => row.labelKey),
    ]);

    for (const key of keys) {
      expect(lookup(en, key)).toBeTypeOf('string');
      expect(lookup(ua, key)).toBeTypeOf('string');
    }
  });
});
