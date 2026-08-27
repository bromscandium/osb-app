import type { SplitPart } from './split';

export const sameValues = <T extends object>(one: T, other: T): boolean => {
  const keys = new Set([...Object.keys(one), ...Object.keys(other)]);
  const read = (held: T, key: string) => (held as Record<string, unknown>)[key];

  for (const key of keys) if (read(one, key) !== read(other, key)) return false;

  return true;
};

const withoutKey = ({ key: _key, ...rest }: SplitPart) => rest;

export const sameParts = (
  one: readonly SplitPart[],
  other: readonly SplitPart[],
): boolean =>
  one.length === other.length &&
  one.every((part, at) => {
    const counterpart = other[at];

    return counterpart !== undefined
      ? sameValues(withoutKey(part), withoutKey(counterpart))
      : false;
  });
