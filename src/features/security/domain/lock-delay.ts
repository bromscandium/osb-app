import type { TranslationKey } from '@/lib/i18n/keys';

export const lockDelays = [0, 30, 60, 300, 900] as const;

export type LockDelay = (typeof lockDelays)[number];

export const DEFAULT_LOCK_DELAY: LockDelay = 30;

export const LOCK_DELAY_LABELS: Record<LockDelay, TranslationKey> = {
  0: 'security.lockAtOnce',
  30: 'security.lockAfterHalfMinute',
  60: 'security.lockAfterMinute',
  300: 'security.lockAfterFiveMinutes',
  900: 'security.lockAfterQuarterHour',
};

export const asLockDelay = (value: string | null | undefined): LockDelay => {
  if (value === null || value === undefined || value.trim() === '') {
    return DEFAULT_LOCK_DELAY;
  }

  const held = Number(value);

  return (lockDelays as readonly number[]).includes(held)
    ? (held as LockDelay)
    : DEFAULT_LOCK_DELAY;
};

export const lockedAfter = (
  leftAt: number | null,
  now: number,
  delay: number,
): boolean => leftAt !== null && now - leftAt >= delay * 1000;
