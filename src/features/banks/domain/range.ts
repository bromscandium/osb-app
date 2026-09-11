export interface SyncRange {
  from: string;
  to: string;
}

export const LONGEST_WINDOW_MS = 2_678_400_000;
export const STEP_MS = 1000;

export const rangeSince = (
  now: Date,
  seenThrough: string | null,
): SyncRange => {
  const to = now.getTime();

  if (seenThrough === null) {
    return { from: new Date(to).toISOString(), to: new Date(to).toISOString() };
  }

  const at = Date.parse(seenThrough);
  const after = Number.isFinite(at) ? Math.min(at + STEP_MS, to) : to;

  return {
    from: new Date(Math.max(after, to - LONGEST_WINDOW_MS)).toISOString(),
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
