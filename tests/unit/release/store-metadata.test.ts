import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../../../fastlane/metadata/android');
const LOCALES = readdirSync(ROOT);

const LIMITS = {
  'title.txt': 30,
  'short_description.txt': 80,
  'full_description.txt': 4000,
} as const;

const read = (locale: string, file: string): string =>
  readFileSync(join(ROOT, locale, file), 'utf8').trim();

describe('Play Store metadata', () => {
  it('ships both listing locales', () => {
    expect(LOCALES.sort()).toEqual(['en-US', 'uk']);
  });

  it.each(LOCALES)('%s stays within the field limits', (locale) => {
    for (const [file, limit] of Object.entries(LIMITS)) {
      const value = read(locale, file);

      expect(value.length).toBeGreaterThan(0);
      expect(value.length).toBeLessThanOrEqual(limit);
    }
  });

  it.each(LOCALES)('%s changelogs stay within 500 characters', (locale) => {
    const dir = join(ROOT, locale, 'changelogs');

    for (const file of readdirSync(dir)) {
      const value = readFileSync(join(dir, file), 'utf8').trim();
      expect(value.length).toBeLessThanOrEqual(500);
    }
  });

  it('names every changelog after a numeric version code', () => {
    for (const locale of LOCALES) {
      for (const file of readdirSync(join(ROOT, locale, 'changelogs'))) {
        expect(file).toMatch(/^\d+\.txt$/);
      }
    }
  });

  it('has a changelog for the current versionCode in every locale', () => {
    const appConfig = JSON.parse(
      readFileSync(join(import.meta.dir, '../../../app.json'), 'utf8'),
    ) as { expo: { android: { versionCode: number } } };

    const expected = `${appConfig.expo.android.versionCode}.txt`;

    for (const locale of LOCALES) {
      expect(readdirSync(join(ROOT, locale, 'changelogs'))).toContain(expected);
    }
  });

  it('points at the repository in every full description', () => {
    for (const locale of LOCALES) {
      expect(read(locale, 'full_description.txt')).toContain(
        'github.com/bromscandium/osb-app',
      );
    }
  });
});

describe('app config', () => {
  const appConfig = JSON.parse(
    readFileSync(join(import.meta.dir, '../../../app.json'), 'utf8'),
  ) as {
    expo: {
      version: string;
      android: { versionCode: number; blockedPermissions?: string[] };
    };
  };

  const pkg = JSON.parse(
    readFileSync(join(import.meta.dir, '../../../package.json'), 'utf8'),
  ) as { version: string; author: { name: string }; license: string };

  it('keeps app.json and package.json versions in step', () => {
    expect(appConfig.expo.version).toBe(pkg.version);
  });

  it('records authorship and licence', () => {
    expect(pkg.author.name).toBe('bromscandium');
    expect(pkg.license).toBe('MIT');
  });

  it('blocks the permissions the privacy policy says it blocks', () => {
    const blocked = appConfig.expo.android.blockedPermissions ?? [];

    for (const permission of [
      'android.permission.READ_SMS',
      'android.permission.RECEIVE_SMS',
      'android.permission.READ_CONTACTS',
    ]) {
      expect(blocked).toContain(permission);
    }
  });
});
