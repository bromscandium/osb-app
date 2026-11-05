const MOST_KEPT = 12;

const held = new Map<string, unknown>();

export const rangeKey = (from: string, to: string): string => `${from}|${to}`;

export const recall = <T>(key: string): T | undefined =>
  held.get(key) as T | undefined;

export const remember = <T>(key: string, rows: T): void => {
  held.delete(key);
  held.set(key, rows);

  while (held.size > MOST_KEPT) {
    const oldest = held.keys().next().value;
    if (oldest === undefined) break;

    held.delete(oldest);
  }
};

export const forgetRanges = (): void => {
  held.clear();
};
