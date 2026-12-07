import { describe, expect, it } from 'bun:test';

import {
  buildLine,
  configuredFacts,
  numberedVersion,
  shownVersion,
} from '@/features/settings/domain/build-line';

const facts = (abis: readonly string[], split = false, debuggable = false) => ({
  abis,
  split,
  debuggable,
});

describe('buildLine', () => {
  it('has nothing to say without build facts', () => {
    expect(buildLine(null, 'Aster')).toBeNull();
  });

  it('names the codename, the cut and the kind', () => {
    expect(buildLine(facts(['arm64-v8a']), 'Aster')).toBe(
      'Aster · arm64 · release',
    );
    expect(buildLine(facts(['armeabi-v7a'], false, true), 'Aster')).toBe(
      'Aster · arm32 · debug',
    );
  });

  it('keeps an unknown single ABI as it is', () => {
    expect(buildLine(facts(['mips']), null)).toBe('mips · release');
  });

  it('reads several ABIs as universal and a split build as split', () => {
    expect(buildLine(facts(['arm64-v8a', 'x86']), undefined)).toBe(
      'universal · release',
    );
    expect(buildLine(facts(['arm64-v8a'], true), 42)).toBe('split · release');
  });

  it('drops the cut when no ABI is known', () => {
    expect(buildLine(facts([]), 'Aster')).toBe('Aster · release');
  });
});

describe('the version shown to the user', () => {
  it('prefers the version the installed build carries', () => {
    expect(
      shownVersion(
        { version: '1.10.1.3dev', debuggable: false, abis: [], split: false },
        '1.10.1dev',
      ),
    ).toBe('1.10.1.3dev');
  });

  it('falls back to the configured version without a native one', () => {
    expect(shownVersion(null, '1.10.1dev')).toBe('1.10.1dev');
    expect(
      shownVersion(
        { version: null, debuggable: false, abis: [], split: false },
        '1.10.1dev',
      ),
    ).toBe('1.10.1dev');
  });

  it('has a last resort when nothing is known', () => {
    expect(shownVersion(null, undefined)).toBe('1.0.0');
  });
});

describe('numberedVersion', () => {
  it('puts the build number after the three-part version', () => {
    expect(numberedVersion('1.12.0dev', 42)).toBe('1.12.0.42dev');
  });

  it('keeps the version when there is no build number', () => {
    expect(numberedVersion('1.12.0dev', undefined)).toBe('1.12.0dev');
  });
});

describe('configuredFacts', () => {
  it('is empty without a build number and a release otherwise', () => {
    expect(configuredFacts('1.12.0dev', undefined)).toBeNull();
    expect(configuredFacts('1.12.0dev', '7')?.version).toBe('1.12.0.7dev');
  });
});
