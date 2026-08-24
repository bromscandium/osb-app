export interface SyncRange {
  from: string;
  to: string;
}

export const SYNC_OVERLAP_MS = 600_000;

export const rangeSince = (now: Date, since: string | null): SyncRange => {
  const at = since === null ? now.getTime() : Date.parse(since);
  const start = Number.isFinite(at) ? at : now.getTime();
  const to = now.getTime();

  return {
    from: new Date(Math.min(start, to) - SYNC_OVERLAP_MS).toISOString(),
    to: new Date(to).toISOString(),
  };
};
