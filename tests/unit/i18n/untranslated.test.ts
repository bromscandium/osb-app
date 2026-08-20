import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isShared } from './shared-words';

type Tree = { [key: string]: string | Tree };

const LOCALES = join(import.meta.dir, '../../../src/lib/i18n/locales');
const REFERENCE = 'en';

const languages = readdirSync(LOCALES)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''))
  .filter((language) => language !== REFERENCE)
  .sort();

const treeOf = (language: string): Tree =>
  JSON.parse(readFileSync(join(LOCALES, `${language}.json`), 'utf8')) as Tree;

const entries = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : entries(value, `${prefix}${key}.`),
  );

const english = new Map(entries(treeOf(REFERENCE)));

describe('locales', () => {
  it.each(languages)(
    '%s says nothing in English it should say in its own words',
    (language) => {
      const copied = entries(treeOf(language))
        .filter(
          ([key, value]) => english.get(key) === value && !isShared(value),
        )
        .map(([key]) => key);

      expect(copied).toEqual([]);
    },
  );
});
