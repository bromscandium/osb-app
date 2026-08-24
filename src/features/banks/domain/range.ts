export interface SyncRange {
  from: string;
  to: string;
}

export const LONGEST_WINDOW_MS = 2_678_400_000;

export const rangeSince = (now: Date, since: string | null): SyncRange => {
  const at = since === null ? now.getTime() : Date.parse(since);
  const to = now.getTime();
  const start = Number.isFinite(at) ? Math.min(at, to) : to;

  return {
    from: new Date(Math.max(start, to - LONGEST_WINDOW_MS)).toISOString(),
    to: new Date(to).toISOString(),
  };
};

export const newestOf = (occurred: readonly string[]): string | null => {
  let newest: string | null = null;
  let mark = Number.NEGATIVE_INFINITY;

  for (const one of occurred) {
    const at = Date.parse(one);
    if (!Number.isFinite(at) || at <= mark) continue;

    newest = one;
    mark = at;
  }

  return newest;
};
