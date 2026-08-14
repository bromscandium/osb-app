export const ANY_HOUR = -1;
export const HOURS_IN_DAY = 24;
const MINUTES_IN_HOUR = 60;

export interface RefreshTime {
  hour: number;
  minute: number;
}

export const ANY_TIME: RefreshTime = { hour: ANY_HOUR, minute: 0 };

export const isAnyTime = (time: RefreshTime): boolean =>
  time.hour < 0 || time.hour >= HOURS_IN_DAY;

const clampMinute = (value: number): number =>
  Number.isFinite(value) && value > 0
    ? Math.min(MINUTES_IN_HOUR - 1, Math.floor(value))
    : 0;

export const asRefreshTime = (stored: string | number | null): RefreshTime => {
  const text = String(stored ?? '').trim();
  if (text.length === 0) return ANY_TIME;

  const [written = '', after = ''] = text.split(':');
  const hour = Math.floor(Number(written));

  if (!Number.isFinite(hour) || hour < 0 || hour >= HOURS_IN_DAY) {
    return ANY_TIME;
  }

  return { hour, minute: clampMinute(Number(after)) };
};

export const refreshTimeText = (time: RefreshTime): string =>
  isAnyTime(time)
    ? String(ANY_HOUR)
    : `${time.hour}:${clampMinute(time.minute)}`;

const minutesOf = (time: RefreshTime): number =>
  time.hour * MINUTES_IN_HOUR + clampMinute(time.minute);

export const dueForRates = (
  fetchedAt: string | null,
  now: Date,
  time: RefreshTime,
): boolean => {
  if (fetchedAt === null) return true;

  const last = new Date(fetchedAt);
  if (Number.isNaN(last.getTime())) return true;

  const sameDay =
    last.getFullYear() === now.getFullYear() &&
    last.getMonth() === now.getMonth() &&
    last.getDate() === now.getDate();

  if (sameDay) return false;
  if (isAnyTime(time)) return true;

  return now.getHours() * MINUTES_IN_HOUR + now.getMinutes() >= minutesOf(time);
};

export const atTime = (time: RefreshTime): Date =>
  new Date(
    2026,
    0,
    1,
    isAnyTime(time) ? 0 : time.hour,
    isAnyTime(time) ? 0 : clampMinute(time.minute),
    0,
    0,
  );

export const timeFrom = (stamp: string): RefreshTime => {
  const at = new Date(stamp);

  return Number.isNaN(at.getTime())
    ? ANY_TIME
    : { hour: at.getHours(), minute: at.getMinutes() };
};
