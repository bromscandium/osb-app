import {
  aheadOf,
  defaultTiming,
  heldTiming,
  MOST_DAYS,
  type NoticeTiming,
} from '@/features/notifications/domain/schedule';

export interface DueRecurrence {
  id: string;
  nextRunAt: string | null;
  autoPost: boolean | null;
  remindOn: boolean;
  remindDays: number;
  remindHour: number;
  remindMinute: number;
}

export interface Reminder {
  id: string;
  at: string;
}

export const reminderTiming = (row: DueRecurrence): NoticeTiming | null =>
  row.remindOn
    ? heldTiming({
        days: row.remindDays,
        hour: row.remindHour,
        minute: row.remindMinute,
      })
    : null;

export const daysBeforeFrom = (typed: string): number => {
  // Stryker disable next-line MethodExpression: Number() ignores surrounding whitespace, so trimming before it changes nothing
  const held = Math.trunc(Number(typed.trim().replace(',', '.')));

  if (typed.trim() === '' || !Number.isFinite(held) || held < 0) {
    return defaultTiming().days;
  }

  return Math.min(MOST_DAYS, held);
};

const reminderOf = (row: DueRecurrence): Reminder | null => {
  const timing = reminderTiming(row);
  // Stryker disable next-line ConditionalExpression: a null next run already fails Date.parse inside aheadOf, which returns no reminder
  if (row.autoPost || row.nextRunAt === null || !timing) return null;

  const at = aheadOf(row.nextRunAt, timing);

  return at ? { id: row.id, at } : null;
};

export const remindersFor = (
  rows: readonly DueRecurrence[],
  now: Date,
): Reminder[] =>
  rows
    .map(reminderOf)
    .filter((reminder): reminder is Reminder => reminder !== null)
    .filter((reminder) => Date.parse(reminder.at) > now.getTime())
    .sort((left, right) => left.at.localeCompare(right.at));

export const heldIds = (stored: string | null): Record<string, string> => {
  // Stryker disable next-line ConditionalExpression: JSON.parse of null gives null and of an empty string throws, and both already end in an empty record
  if (!stored) return {};

  try {
    const parsed = JSON.parse(stored) as unknown;

    return typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
};

export const clockAt = (hour: number, minute: number): string => {
  const held = new Date();
  held.setHours(hour, minute, 0, 0);

  return held.toISOString();
};
