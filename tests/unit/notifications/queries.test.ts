import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { noticeTemplates } from '@/lib/providers/notices/templates';
import { institutions } from '@/features/banks/domain/institutions';

const MANIFEST = join(
  import.meta.dir,
  '../../../modules/osb-notices/android/src/main/AndroidManifest.xml',
);

const declared = (): string[] => {
  const xml = readFileSync(MANIFEST, 'utf8');
  const block = /<queries>([\s\S]*?)<\/queries>/.exec(xml)?.[1] ?? '';

  return [...block.matchAll(/android:name="([^"]+)"/g)].map((one) => one[1]!);
};

const watched = [
  ...new Set(noticeTemplates.flatMap((template) => [...template.packages])),
];

describe('the apps the phone lets us look for', () => {
  it('names every package a template reads, and no other', () => {
    expect(declared().sort()).toEqual([...watched].sort());
  });

  it('asks for no blanket permission to see them', () => {
    expect(readFileSync(MANIFEST, 'utf8')).not.toContain('QUERY_ALL_PACKAGES');
  });
});

describe('every bank a template reads', () => {
  it('is an institution the app can name', () => {
    const known = new Set(institutions.map((one) => one.id));

    const strangers = noticeTemplates
      .filter((template) => template.packages.length > 0)
      .map((template) => template.institutionId)
      .filter((id) => !known.has(id));

    expect(strangers).toEqual([]);
  });
});
