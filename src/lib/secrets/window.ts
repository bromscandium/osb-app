export const VAULT_WINDOWS = [1, 7, 14, 30] as const;
export type VaultWindow = (typeof VAULT_WINDOWS)[number];

export const DEFAULT_WINDOW: VaultWindow = 7;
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

export const warnAt = (expiresAt: string | null): string | null => {
  if (!expiresAt) return null;

  const at = Date.parse(expiresAt);
  if (!Number.isFinite(at)) return null;

  return new Date(at - WARN_HOURS * HOUR).toISOString();
};

export const isWindow = (value: number): value is VaultWindow =>
  (VAULT_WINDOWS as readonly number[]).includes(value);
