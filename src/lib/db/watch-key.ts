export const watchKey = (tables: readonly string[]): string =>
  [...tables].sort().join(' ');

export const watchedTables = (key: string): ReadonlySet<string> =>
  new Set(key.length === 0 ? [] : key.split(' '));
