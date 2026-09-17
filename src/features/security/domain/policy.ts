export const secretKinds = ['pin', 'password'] as const;
export type SecretKind = (typeof secretKinds)[number];

export const MIN_PIN_LENGTH = 6;
export const MIN_PASSWORD_LENGTH = 8;

export type SecretProblem = 'tooShort' | 'notNumeric';

export const MAX_FREE_ATTEMPTS = 5;
export const DEFAULT_WIPE_AFTER = 10;
export const MAX_WIPE_AFTER = 99;

export const clampWipeAfter = (value: number): number => {
  if (!Number.isFinite(value)) return DEFAULT_WIPE_AFTER;

  return Math.min(MAX_WIPE_AFTER, Math.max(3, Math.floor(value)));
};
const MINUTE_MS = 60_000;

export const BACKOFF_MINUTES = [1, 2, 5, 10, 15, 30] as const;
export const MAX_BACKOFF_MS = Math.max(...BACKOFF_MINUTES) * MINUTE_MS;

export const backoffFor = (failures: number): number => {
  if (failures <= MAX_FREE_ATTEMPTS) return 0;

  const step = failures - MAX_FREE_ATTEMPTS - 1;
  const minutes =
    BACKOFF_MINUTES[Math.min(step, BACKOFF_MINUTES.length - 1)] ??
    BACKOFF_MINUTES[0];

  return minutes * MINUTE_MS;
};

export const remainingLockout = (
  failures: number,
  lastFailureAt: number | null,
  now: number,
): number => {
  if (lastFailureAt === null) return 0;

  return Math.max(0, lastFailureAt + backoffFor(failures) - now);
};

export const minimumLength = (kind: SecretKind): number =>
  kind === 'pin' ? MIN_PIN_LENGTH : MIN_PASSWORD_LENGTH;

export const validateSecret = (
  kind: SecretKind,
  secret: string,
): SecretProblem | null => {
  if (secret.length < minimumLength(kind)) return 'tooShort';
  if (kind === 'pin' && !/^[0-9]+$/.test(secret)) return 'notNumeric';
  return null;
};

export const screenshotPolicies = ['auto', 'allow', 'block'] as const;
export type ScreenshotPolicy = (typeof screenshotPolicies)[number];

export const asScreenshotPolicy = (
  value: string | null | undefined,
): ScreenshotPolicy =>
  value === 'allow' || value === 'block' ? value : 'auto';

export const capturesAllowed = (
  policy: ScreenshotPolicy,
  guarded: boolean,
): boolean => {
  if (policy === 'allow') return true;
  if (policy === 'block') return false;

  return !guarded;
};

export const openedByWidget = (
  url: string | null,
  pass: string | null,
): boolean =>
  url !== null && pass !== null && pass.length > 0 && url.includes(pass);

export const guardedAtLaunch = (
  lockEnabled: boolean,
  hasSecret: boolean,
  widgetLock: boolean,
  fromWidget: boolean,
): boolean => {
  if (!lockEnabled || !hasSecret) return false;

  return fromWidget ? widgetLock : true;
};
