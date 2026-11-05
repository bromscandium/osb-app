export interface NoticeTiming {
  days: number;
  hour: number;
  minute: number;
}

export const MOST_DAYS = 90;

export const defaultTiming = (): NoticeTiming => ({
  days: 1,
  hour: 12,
  minute: 0,
});

const whole = (value: unknown, fallback: number, most: number): number => {
  const held = Math.trunc(Number(value));

  return Number.isFinite(held) && held >= 0 && held <= most ? held : fallback;
};

export const heldTiming = (timing: NoticeTiming): NoticeTiming => ({
  days: Math.min(MOST_DAYS, whole(timing.days, 1, Number.MAX_SAFE_INTEGER)),
  hour: whole(timing.hour, 12, 23),
  minute: whole(timing.minute, 0, 59),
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
