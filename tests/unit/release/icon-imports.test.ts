import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    return statSync(path).isDirectory()
      ? walk(path)
      : /\.tsx?$/.test(path)
        ? [path]
        : [];
  });

const sources = walk('src').map((path) => ({
  path,
  text: readFileSync(path, 'utf8'),
}));

const BARREL = /import\s+\{[^}]*\}\s+from\s+'lucide-react-native'/g;
const TYPE_ONLY = /import\s+type\s+\{[^}]*\}\s+from\s+'lucide-react-native'/g;

describe('how icons reach the bundle', () => {
  it('never imports values from the package root', () => {
    const offenders = sources
      .filter(({ text }) => {
        const all = text.match(BARREL)?.length ?? 0;
        const typed = text.match(TYPE_ONLY)?.length ?? 0;

        return all > typed;
      })
      .map(({ path }) => path);

    expect(offenders).toEqual([]);
  });

  it('still reaches icons, so the rule is not vacuous', () => {
    const deep = sources.filter(({ text }) =>
      text.includes("from 'lucide-react-native/icons/"),
    );

    expect(deep.length).toBeGreaterThan(15);
  });

  it('leaves type-only imports alone, they cost nothing at runtime', () => {
    const typed = sources.filter(({ text }) => TYPE_ONLY.test(text));

    expect(typed.length).toBeGreaterThan(0);
  });
});
