import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

import { aliasFor, appIconNames } from '@/features/appearance/domain/app-icons';

const MODULE =
  'modules/osb-icons/android/src/main/java/expo/modules/osbicons/OsbIconsModule.kt';

describe('the launcher icon a person picks', () => {
  it('is always an alias, never the activity every alias targets', () => {
    for (const name of appIconNames) {
      expect(aliasFor(name)).toStartWith('MainActivityIcon');
    }
  });

  it('gives the plain icon an alias of its own', () => {
    expect(aliasFor('default')).toBe('MainActivityIconDefault');
  });

  it('leaves MainActivity out of the list the module toggles', () => {
    const kotlin = readFileSync(MODULE, 'utf8');

    expect(kotlin).toContain('ALIAS_PREFIX = "MainActivityIcon"');
    expect(kotlin).not.toContain('"MainActivity"');
  });
});
