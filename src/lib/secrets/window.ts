export const DEFAULT_WINDOW = 7;
export const MAX_WINDOW = 365;
export const WARN_HOURS = 24;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const expiryFrom = (now: Date, days: number): string =>
  new Date(now.getTime() + Math.max(1, days) * DAY).toISOString();

export const isOpen = (expiresAt: string | null, now: Date): boolean => {
  if (!expiresAt) return false;

  const at = Date.parse(expiresAt);

  return Number.isFinite(at) && at > now.getTime();
};

export const hoursLeft = (expiresAt: string | null, now: Date): number => {
  if (!expiresAt) return 0;

  const at = Date.parse(expiresAt);
  if (!Number.isFinite(at)) return 0;

  return Math.max(0, Math.ceil((at - now.getTime()) / HOUR));
};

const SOONEST_WARNING_MS = 60_000;

/**
 * A day before the window shuts, unless the window is shorter than that: then
 * the warning is due the moment it is set, and a warning nobody schedules is
 * the same as no warning at all.
 */
export const warnAt = (
  expiresAt: string | null,
  now: Date = new Date(),
): string | null => {
  if (!expiresAt) return null;

  const at = Date.parse(expiresAt);
  if (!Number.isFinite(at)) return null;

  const soonest = now.getTime() + SOONEST_WARNING_MS;
  const when = Math.max(at - WARN_HOURS * HOUR, soonest);

  return when < at ? new Date(when).toISOString() : null;
};

export const clampWindow = (value: number): number => {
  if (!Number.isFinite(value)) return DEFAULT_WINDOW;

  return Math.min(MAX_WINDOW, Math.max(1, Math.floor(value)));
};
