export const OPEN_SWEEP_GAP_MS = 5 * 60_000;

export const sweepDue = (last: string | null, now: Date): boolean => {
  const at = last === null ? Number.NaN : Date.parse(last);

  return Number.isNaN(at) || now.getTime() - at >= OPEN_SWEEP_GAP_MS;
};
