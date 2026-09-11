import { noticeList, type NoticeKind } from './kinds';

export interface NoticeTiming {
  days: number;
  hour: number;
  minute: number;
}

export type NoticeSchedule = Partial<Record<NoticeKind, NoticeTiming>>;

export const SCHEDULE_KEY = 'notifications.schedule';

export const MOST_DAYS = 90;

export const scheduledKinds = (): NoticeKind[] =>
  noticeList.filter((entry) => entry.scheduled).map((entry) => entry.key);

export const defaultTiming = (): NoticeTiming => ({
  days: 1,
  hour: 12,
  minute: 0,
});

const whole = (value: unknown, fallback: number, most: number): number => {
  const held = Math.trunc(Number(value));

  return Number.isFinite(held) && held >= 0 && held <= most ? held : fallback;
};

export const timingOf = (
  schedule: NoticeSchedule,
  kind: NoticeKind,
): NoticeTiming => schedule[kind] ?? defaultTiming();

export const readSchedule = (stored: string | null): NoticeSchedule => {
  if (!stored) return {};

  let held: unknown;

  try {
    held = JSON.parse(stored);
  } catch {
    return {};
  }

  if (typeof held !== 'object' || held === null) return {};

  const read = held as Record<string, unknown>;
  const schedule: NoticeSchedule = {};

  for (const kind of scheduledKinds()) {
    const entry = read[kind];
    if (typeof entry !== 'object' || entry === null) continue;

    const timing = entry as Record<string, unknown>;

    schedule[kind] = {
      days: Math.max(1, whole(timing.days, 1, MOST_DAYS)),
      hour: whole(timing.hour, 12, 23),
      minute: whole(timing.minute, 0, 59),
    };
  }

  return schedule;
};

export const withTiming = (
  schedule: NoticeSchedule,
  kind: NoticeKind,
  timing: NoticeTiming,
): NoticeSchedule => ({
  ...schedule,
  [kind]: {
    days: Math.max(1, Math.min(MOST_DAYS, Math.trunc(timing.days) || 1)),
    hour: whole(timing.hour, 12, 23),
    minute: whole(timing.minute, 0, 59),
  },
});

export const nextOccurrence = (from: Date, timing: NoticeTiming): Date => {
  const when = new Date(from);
  when.setHours(timing.hour, timing.minute, 0, 0);

  if (timing.days > 1) {
    when.setDate(from.getDate() + timing.days);
    return when;
  }

  if (when.getTime() <= from.getTime()) when.setDate(when.getDate() + 1);

  return when;
};

export const aheadOf = (
  target: string,
  timing: NoticeTiming,
): string | null => {
  const due = Date.parse(target);
  if (!Number.isFinite(due)) return null;

  const when = new Date(due);
  when.setDate(when.getDate() - Math.max(0, timing.days));
  when.setHours(timing.hour, timing.minute, 0, 0);

  return when.toISOString();
};
