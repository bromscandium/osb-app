import { addMonths, localDay, startOfMonth } from '@/lib/time';

export interface CalendarDay {
  key: string;
  date: Date;
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export { localDay as isoDay } from '@/lib/time';

export const sameDay = (a: Date, b: Date): boolean =>
  localDay(a) === localDay(b);

export { addMonths, startOfMonth } from '@/lib/time';

export const WEEK_STARTS_ON = 1;
const WEEKS = 6;
const DAYS_IN_WEEK = 7;

export const buildMonth = (
  month: Date,
  today = new Date(),
): CalendarDay[][] => {
  const first = startOfMonth(month);
  const offset = (first.getDay() - WEEK_STARTS_ON + 7) % 7;

  const start = new Date(first);
  start.setDate(first.getDate() - offset);

  const weeks: CalendarDay[][] = [];

  for (let week = 0; week < WEEKS; week += 1) {
    const days: CalendarDay[] = [];

    for (let day = 0; day < DAYS_IN_WEEK; day += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + week * DAYS_IN_WEEK + day);

      days.push({
        key: localDay(date),
        date,
        dayOfMonth: date.getDate(),
        inCurrentMonth: date.getMonth() === first.getMonth(),
        isToday: sameDay(date, today),
      });
    }

    weeks.push(days);
  }

  return weeks;
};

export const weekdayLabels = (locale: string): string[] => {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });

  const monday = new Date(2026, 0, 5);

  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return formatter.format(date);
  });
};

export const withDayOf = (original: Date, day: Date): Date => {
  const next = new Date(original);
  next.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
  return next;
};

export const monthTitle = (month: Date, locale: string): string => {
  const name = new Intl.DateTimeFormat(locale, { month: 'long' }).format(month);

  return `${name} ${month.getFullYear()}`;
};

export const monthBounds = (month: Date): { from: string; to: string } => {
  const first = startOfMonth(month);
  const start = new Date(first);
  start.setDate(first.getDate() - 7);

  const end = addMonths(first, 1);
  end.setDate(end.getDate() + 7);

  return { from: localDay(start), to: `${localDay(end)}T23:59:59.999Z` };
};

const fromDayKey = (key: string): Date => {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);

  return new Date(year, month - 1, day);
};

export const periodTitle = (
  from: string,
  to: string | null,
  locale: string,
): string => {
  const formatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const first = formatter.format(fromDayKey(from));

  return to === null || to === from
    ? first
    : `${first} – ${formatter.format(fromDayKey(to))}`;
};
