export interface BuildFacts {
  debuggable: boolean;
  abis: readonly string[];
  split: boolean;
}

const SHORT: Record<string, string> = {
  'arm64-v8a': 'arm64',
  'armeabi-v7a': 'arm32',
  x86_64: 'x86_64',
  x86: 'x86',
};

export const buildLine = (
  facts: BuildFacts | null,
  codename: unknown,
): string | null => {
  if (!facts) return null;

  const kind = facts.debuggable ? 'debug' : 'release';
  const cut = facts.split
    ? 'split'
    : facts.abis.length === 1
      ? (SHORT[facts.abis[0] ?? ''] ?? facts.abis[0] ?? '')
      : facts.abis.length > 1
        ? 'universal'
        : '';

  return [typeof codename === 'string' ? codename : '', cut, kind]
    .filter((part) => part.length > 0)
    .join(' · ');
};
