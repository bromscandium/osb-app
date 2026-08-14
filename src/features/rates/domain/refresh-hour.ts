export const ANY_HOUR = -1;
export const HOURS_IN_DAY = 24;

export const asHour = (value: string | number | null): number => {
  const hour = Math.floor(Number(value));

  if (!Number.isFinite(hour) || hour < 0 || hour >= HOURS_IN_DAY) {
    return ANY_HOUR;
  }

  return hour;
};

export const dueForRates = (
  fetchedAt: string | null,
  now: Date,
  hour: number,
): boolean => {
  if (fetchedAt === null) return true;

  const last = new Date(fetchedAt);
  if (Number.isNaN(last.getTime())) return true;

  const sameDay =
    last.getFullYear() === now.getFullYear() &&
    last.getMonth() === now.getMonth() &&
    last.getDate() === now.getDate();

  if (asHour(hour) === ANY_HOUR) return !sameDay;

  return !sameDay && now.getHours() >= asHour(hour);
};

export const hourLabel = (hour: number, locale: string): string => {
  if (asHour(hour) === ANY_HOUR) return '';

  const at = new Date(2026, 0, 1, asHour(hour), 0, 0);

  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(at);
  } catch {
    return `${String(asHour(hour)).padStart(2, '0')}:00`;
  }
};
