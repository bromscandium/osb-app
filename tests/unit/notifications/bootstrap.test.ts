import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../../../src');

const read = (path: string): string => readFileSync(path, 'utf8');

const imported = (text: string): string[] =>
  [...text.matchAll(/from '(@\/[^']+)'/g)].map((one) => one[1] ?? '');

const resolve = (spec: string): string | null => {
  const base = join(ROOT, spec.slice(2));

  for (const suffix of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
    try {
      readdirSync(join(base, '..'));
      readFileSync(`${base}${suffix}`, 'utf8');
      return `${base}${suffix}`;
    } catch {
      continue;
    }
  }

  return null;
};

const reached = (entry: string): Set<string> => {
  const seen = new Set<string>();
  const left = [entry];

  while (left.length > 0) {
    const path = left.pop();
    if (path === undefined || seen.has(path)) continue;
    seen.add(path);

    for (const spec of imported(read(path))) {
      const held = resolve(spec);
      if (held) left.push(held);
    }
  }

  return seen;
};

describe('what the app boots before its providers', () => {
  it('never reaches for a QueryClient, which is not there yet', () => {
    const files = [...reached(join(ROOT, 'hooks/useAppBootstrap.ts'))];

    const offenders = files.filter((path) =>
      /\buseQuery\b|\buseQueryClient\b|\buseMutation\b/.test(read(path)),
    );

    expect(offenders.map((path) => path.replace(ROOT, ''))).toEqual([]);
  });
});
