import { describe, expect, it } from 'bun:test';

import { buildLine } from '@/features/settings/domain/build-line';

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
