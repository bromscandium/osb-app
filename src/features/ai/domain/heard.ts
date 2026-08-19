export const QUIET_DB = -40;
export const SHORTEST_MS = 700;

export const heardSomething = (
  loudestDb: number,
  durationMs: number,
): boolean => durationMs >= SHORTEST_MS && loudestDb > QUIET_DB;
