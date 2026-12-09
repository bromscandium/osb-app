import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { noticeBanks } from '@/lib/providers/notices/banks';
import { institutions } from '@/features/banks/domain/institutions';

const MANIFEST = join(
  import.meta.dir,
  '../../../modules/osb-notices/android/src/main/AndroidManifest.xml',
);

const declared = (): string[] => {
  const xml = readFileSync(MANIFEST, 'utf8');
  const block = /<queries>([\s\S]*?)<\/queries>/.exec(xml)?.[1] ?? '';

  return [...block.matchAll(/<package android:name="([^"]+)"/g)].map(
    (one) => one[1]!,
  );
};

const watched = [...new Set(noticeBanks.flatMap((bank) => [...bank.packages]))];

describe('the apps the phone lets us look for', () => {
  it('names every package a bank reads, and no other', () => {
    expect(declared().sort()).toEqual([...watched].sort());
  });

  it('asks for no blanket permission to see them', () => {
    expect(readFileSync(MANIFEST, 'utf8')).not.toContain('QUERY_ALL_PACKAGES');
  });
});

describe('every bank a bank reads', () => {
  it('is an institution the app can name', () => {
    const known = new Set(institutions.map((one) => one.id));

    const strangers = noticeBanks
      .filter((bank) => bank.packages.length > 0)
      .map((bank) => bank.institutionId)
      .filter((id) => !known.has(id));

    expect(strangers).toEqual([]);
  });
});
