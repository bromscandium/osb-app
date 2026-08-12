import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Tree = { [key: string]: string | Tree };

const LOCALES = join(import.meta.dir, '../../../src/lib/i18n/locales');
const INDEX = join(import.meta.dir, '../../../src/lib/i18n/index.ts');
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const REFERENCE = 'en';

const languages = readdirSync(LOCALES)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''))
  .sort();

const others = languages.filter((language) => language !== REFERENCE);

const trees = new Map<string, Tree>(
  languages.map((language) => [
    language,
    JSON.parse(readFileSync(join(LOCALES, `${language}.json`), 'utf8')) as Tree,
  ]),
);

const treeOf = (language: string): Tree => trees.get(language) as Tree;

const entries = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : entries(value, `${prefix}${key}.`),
  );

const keysOf = (language: string): string[] =>
  entries(treeOf(language)).map(([key]) => key);

const baseKeys = (language: string): Set<string> =>
  new Set(keysOf(language).map((key) => key.replace(PLURAL_SUFFIX, '')));

const pluralGroups = (language: string): Map<string, Set<string>> => {
  const groups = new Map<string, Set<string>>();

  for (const key of keysOf(language)) {
    const category = PLURAL_SUFFIX.exec(key)?.[1];
    if (!category) continue;

    const stem = key.replace(PLURAL_SUFFIX, '');
    groups.set(stem, (groups.get(stem) ?? new Set()).add(category));
  }

  return groups;
};

const placeholders = (value: string): string =>
  [...value.matchAll(/\{\{\s*(\w+)/g)]
    .map((match) => match[1])
    .sort()
    .join();

describe('locales', () => {
  it('has more than one to choose from', () => {
    expect(languages).toContain(REFERENCE);
    expect(languages.length).toBeGreaterThan(1);
  });

  it('registers every file it ships', () => {
    const source = readFileSync(INDEX, 'utf8');

    for (const language of languages) {
      expect(source).toContain(`./locales/${language}.json`);
    }
  });

  it('names every language in a code the platform recognises', () => {
    for (const language of languages) {
      const categories = new Intl.PluralRules(language).resolvedOptions()
        .pluralCategories;

      expect(categories).toContain('other');
      expect(
        new Intl.DisplayNames(['en'], { type: 'language' }).of(language),
      ).not.toBe(language);
    }
  });

  it.each(others)('%s translates every key English has', (language) => {
    const missing = [...baseKeys(REFERENCE)].filter(
      (key) => !baseKeys(language).has(key),
    );

    expect(missing).toEqual([]);
  });

  it.each(others)('%s adds no key English does not have', (language) => {
    const extra = [...baseKeys(language)].filter(
      (key) => !baseKeys(REFERENCE).has(key),
    );

    expect(extra).toEqual([]);
  });

  it.each(languages)(
    '%s carries every plural form its language needs',
    (language) => {
      const required = [
        ...new Intl.PluralRules(language).resolvedOptions().pluralCategories,
      ].sort();

      for (const [stem, forms] of pluralGroups(language)) {
        expect([stem, [...forms].sort()]).toEqual([stem, required]);
      }
    },
  );

  it.each(others)('%s pluralises exactly what English does', (language) => {
    expect([...pluralGroups(language).keys()].sort()).toEqual(
      [...pluralGroups(REFERENCE).keys()].sort(),
    );
  });

  it.each(languages)('%s leaves no value empty', (language) => {
    const blank = entries(treeOf(language))
      .filter(([, value]) => value.trim().length === 0)
      .map(([key]) => key);

    expect(blank).toEqual([]);
  });

  it.each(others)('%s keeps every placeholder English uses', (language) => {
    const english = new Map(entries(treeOf(REFERENCE)));

    const mismatched = entries(treeOf(language))
      .filter(([key, value]) => {
        const reference =
          english.get(key) ??
          english.get(key.replace(PLURAL_SUFFIX, '_other')) ??
          english.get(key.replace(PLURAL_SUFFIX, '_one'));

        return reference !== undefined
          ? placeholders(reference) !== placeholders(value)
          : false;
      })
      .map(([key]) => key);

    expect(mismatched).toEqual([]);
  });
});
