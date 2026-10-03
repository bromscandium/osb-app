import { describe, expect, it } from 'bun:test';
import i18next from 'i18next';
import { readdirSync, readFileSync } from 'node:fs';
import type { TranslationKey } from '@/lib/i18n/keys';
import { join } from 'node:path';

type Tree = { [key: string]: string | Tree };

const LOCALES = join(import.meta.dir, '../../../src/lib/i18n/locales');
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

const languages = readdirSync(LOCALES)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''))
  .sort();

const trees = new Map<string, Tree>(
  languages.map((language) => [
    language,
    JSON.parse(readFileSync(join(LOCALES, `${language}.json`), 'utf8')) as Tree,
  ]),
);

const resources: Record<string, { translation: Tree }> = Object.fromEntries(
  languages.map((language) => [
    language,
    { translation: trees.get(language) as Tree },
  ]),
);

const flatten = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [`${prefix}${key}`]
      : flatten(value, `${prefix}${key}.`),
  );

const pluralKeys: TranslationKey[] = [
  ...new Set(
    flatten(trees.get('en') as Tree)
      .filter((key) => PLURAL_SUFFIX.test(key))
      .map((key) => key.replace(PLURAL_SUFFIX, '') as TranslationKey),
  ),
].sort();

const COUNTS = [0, 1, 2, 3, 5, 11, 21, 100];

void i18next.init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

describe('plural keys', () => {
  it('are the ones the app interpolates a count into', () => {
    expect(pluralKeys).toEqual([
      'ai.showAllCited',
      'budgets.daysLeft',
      'categories.childCount',
      'data.importSkipped',
      'items.usage',
      'notifications.draftsCount',
      'recurring.posted',
      'reports.timesBought',
      'security.errors.tooShort',
      'security.methodHints.password',
      'security.methodHints.pin',
      'tags.usage',
      'transactions.deleteChosen',
      'transactions.splitParts',
    ]);
  });

  it.each(languages)('%s resolves every count to real text', (language) => {
    const fixed = i18next.getFixedT(language);

    const unresolved = pluralKeys.flatMap((key) =>
      COUNTS.filter((count) => {
        const text = fixed(key, { count });
        return text === key || text.length === 0 || text.includes('{{count}}');
      }).map((count) => `${key} @ ${count}`),
    );

    expect(unresolved).toEqual([]);
  });

  it.each(languages)('%s puts the number into the text', (language) => {
    const fixed = i18next.getFixedT(language);

    const missingNumber = pluralKeys.flatMap((key) =>
      COUNTS.filter(
        (count) => !fixed(key, { count }).includes(String(count)),
      ).map((count) => `${key} @ ${count}`),
    );

    expect(missingNumber).toEqual([]);
  });

  it('says one thing for one and another for many, where the language does', () => {
    const inflecting = languages.filter(
      (language) =>
        new Intl.PluralRules(language).resolvedOptions().pluralCategories
          .length > 1,
    );

    for (const language of inflecting) {
      const fixed = i18next.getFixedT(language);
      expect(fixed('tags.usage', { count: 1 })).not.toBe(
        fixed('tags.usage', { count: 5 }),
      );
    }
  });
});
