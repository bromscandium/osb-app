import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  APP_ICONS,
  appIconFor,
  appIconNames,
} from '@/features/appearance/domain/app-icons';
import en from '@/lib/i18n/locales/en.json';
import uk from '@/lib/i18n/locales/uk.json';

interface AlternateIcon {
  name: string;
  android: { foregroundImage: string; backgroundColor: string };
}

const config = JSON.parse(
  readFileSync(join(import.meta.dir, '../../../app.json'), 'utf8'),
) as { expo: { plugins: (string | [string, unknown])[] } };

const alternates = (): AlternateIcon[] => {
  for (const plugin of config.expo.plugins) {
    if (Array.isArray(plugin) && plugin[0] === 'expo-alternate-app-icons') {
      return plugin[1] as AlternateIcon[];
    }
  }

  throw new Error('expo-alternate-app-icons is not configured');
};

describe('launcher icons', () => {
  const declared = alternates();

  it('offers the built-in icon plus one alias each', () => {
    expect(APP_ICONS).toHaveLength(declared.length + 1);
    expect(appIconNames).toHaveLength(APP_ICONS.length);
  });

  it('restores the built-in icon with exactly one entry', () => {
    const builtIn = APP_ICONS.filter((icon) => icon.alternate === null);

    expect(builtIn).toHaveLength(1);
    expect(builtIn[0]?.name).toBe('default');
  });

  it('names an alias the native side actually ships', () => {
    const known = new Set(declared.map((icon) => icon.name));

    for (const icon of APP_ICONS) {
      if (icon.alternate === null) continue;
      expect(known.has(icon.alternate)).toBe(true);
    }
  });

  it('leaves no shipped alias unreachable from the picker', () => {
    const offered = new Set(
      APP_ICONS.map((icon) => icon.alternate).filter(
        (alias): alias is string => alias !== null,
      ),
    );

    for (const icon of declared) {
      expect(offered.has(icon.name)).toBe(true);
    }
  });

  it('previews the colours the alias was built with', () => {
    const byAlias = new Map(declared.map((icon) => [icon.name, icon]));

    for (const icon of APP_ICONS) {
      if (icon.alternate === null) continue;

      const native = byAlias.get(icon.alternate);
      expect(native?.android.backgroundColor.toUpperCase()).toBe(
        icon.background.toUpperCase(),
      );
    }
  });

  it('has a label in both languages', () => {
    for (const icon of APP_ICONS) {
      const key = icon.labelKey.replace('appearance.icons.', '');

      expect(en.appearance.icons).toHaveProperty(key);
      expect(uk.appearance.icons).toHaveProperty(key);
    }
  });

  it('falls back to the built-in icon for a name it does not know', () => {
    expect(appIconFor('nonsense').name).toBe('default');
    expect(appIconFor('inverted').alternate).toBe('IconInverted');
  });
});
