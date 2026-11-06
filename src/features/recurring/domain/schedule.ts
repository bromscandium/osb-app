import type { RecurrenceFrequency } from '@/lib/db';

export const advance = (
  from: Date,
  frequency: RecurrenceFrequency,
  interval: number,
): Date => {
  const step = Math.max(1, Math.trunc(interval));
  const next = new Date(from);

  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + step);
      break;
    case 'weekly':
      next.setDate(next.getDate() + step * 7);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + step);
      break;
    default: {
      const day = next.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + step);

      const lastDay = new Date(
        next.getFullYear(),
        next.getMonth() + 1,
        0,
      ).getDate();

      next.setDate(Math.min(day, lastDay));
    }
  }

  return next;
};

export interface Schedule {
  frequency: RecurrenceFrequency;
  interval: number;
  startsOn: string;
  endsOn: string | null;
  nextRunAt: string | null;
  occurrenceLimit: number | null;
}

const MAX_CATCH_UP = 60;

export const dueRuns = (schedule: Schedule, now: Date): Date[] => {
  const runs: Date[] = [];

  const ends = schedule.endsOn ? new Date(schedule.endsOn) : null;
  let cursor = new Date(schedule.nextRunAt ?? schedule.startsOn);

  while (runs.length < MAX_CATCH_UP && cursor.getTime() <= now.getTime()) {
    if (ends && cursor.getTime() > ends.getTime()) break;
    if (
      schedule.occurrenceLimit !== null &&
      runs.length >= schedule.occurrenceLimit
    ) {
      break;
    }

    runs.push(new Date(cursor));
    cursor = advance(cursor, schedule.frequency, schedule.interval);
  }

  return runs;
};

export const nextRunAfter = (schedule: Schedule, now: Date): Date | null => {
  const runs = dueRuns(schedule, now);
  const last = runs[runs.length - 1];

  const candidate = last
    ? advance(last, schedule.frequency, schedule.interval)
    : new Date(schedule.nextRunAt ?? schedule.startsOn);

  if (
    schedule.endsOn &&
    candidate.getTime() > new Date(schedule.endsOn).getTime()
  ) {
    return null;
  }

  return candidate;
};

export const followingRun = (schedule: Schedule): Date | null => {
  const candidate = advance(
    new Date(schedule.nextRunAt ?? schedule.startsOn),
    schedule.frequency,
    schedule.interval,
  );

  if (
    schedule.endsOn &&
    candidate.getTime() > new Date(schedule.endsOn).getTime()
  ) {
    return null;
  }

  return candidate;
};
