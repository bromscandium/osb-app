import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(import.meta.dir, '../../../src');

const VERIFIED_ON_DEVICE = new Set(['DateTimeFormat', 'NumberFormat']);

const FALLS_BACK = new Map([
  ['DisplayNames', 'features/rates/domain/currency-names.ts'],
]);

const sources = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry) ? [path] : [];
  });

const uses = sources(SRC)
  .filter((path) => !path.includes(`${'locales'}`))
  .flatMap((path) => {
    const text = readFileSync(path, 'utf8');
    return [...text.matchAll(/Intl\.([A-Za-z]+)/g)].map((match) => ({
      path: path.slice(SRC.length + 1),
      api: (match[1] ?? '').replace(/Options$/, ''),
    }));
  });

describe('the Intl surface', () => {
  it('is not empty, or this test is watching nothing', () => {
    expect(uses.length).toBeGreaterThan(0);
  });

  it('uses only what Hermes was seen to honour on a device', () => {
    const unverified = [
      ...new Set(
        uses
          .filter(({ api }) => !VERIFIED_ON_DEVICE.has(api))
          .filter(({ api, path }) => FALLS_BACK.get(api) !== path)
          .map(({ api, path }) => `${api} in ${path}`),
      ),
    ].sort();

    expect(unverified).toEqual([]);
  });

  it('polyfills the plural rules Hermes does not carry', () => {
    const entry = readFileSync(join(SRC, 'lib/i18n/index.ts'), 'utf8');

    expect(entry).toContain("import 'intl-pluralrules'");
    expect(entry.indexOf('intl-pluralrules')).toBeLessThan(
      entry.indexOf("from 'i18next'"),
    );
  });

  it('never asks a formatter to hide a sign, because Hermes ignores that', () => {
    const asking = sources(SRC)
      .filter((path) => readFileSync(path, 'utf8').includes('signDisplay:'))
      .map((path) => path.slice(SRC.length + 1))
      .filter((path) => path !== 'lib/money/format.ts');

    expect(asking).toEqual([]);
  });
});
