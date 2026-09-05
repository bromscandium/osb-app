export const LEAD_HOURS = 12;

export interface DueRecurrence {
  id: string;
  nextRunAt: string | null;
  autoPost: boolean | null;
}

export interface Reminder {
  id: string;
  at: string;
}

const HOUR_MS = 3_600_000;

export const remindAt = (nextRunAt: string, leadHours = LEAD_HOURS): string =>
  new Date(Date.parse(nextRunAt) - leadHours * HOUR_MS).toISOString();

export const remindersFor = (
  rows: readonly DueRecurrence[],
  now: Date,
  at: (nextRunAt: string) => string = (nextRunAt) => remindAt(nextRunAt),
): Reminder[] =>
  rows
    .filter((row) => !row.autoPost && row.nextRunAt !== null)
    .map((row) => ({
      id: row.id,
      at: at(String(row.nextRunAt)),
    }))
    .filter((reminder) => Date.parse(reminder.at) > now.getTime())
    .sort((left, right) => left.at.localeCompare(right.at));

export const heldIds = (stored: string | null): Record<string, string> => {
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
