import type { Grain } from './cash-flow';

export const spans = ['month', 'quarter', 'year', 'custom'] as const;
export type Span = (typeof spans)[number];

export interface DayRange {
  from: string;
  to: string;
}

export interface PeriodCursor {
  span: Span;
  anchor: string;
  custom: DayRange;
}

const DAY_MS = 86_400_000;
const QUARTER_MONTHS = 3;

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const endOfDay = (date: Date): Date =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );

const bounds = (first: Date, last: Date): DayRange => ({
  from: startOfDay(first).toISOString(),
  to: endOfDay(last).toISOString(),
});

export const quarterOf = (month: number): number =>
  Math.floor(month / QUARTER_MONTHS);

export const rangeOf = (cursor: PeriodCursor): DayRange => {
  const anchor = new Date(cursor.anchor);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();

  switch (cursor.span) {
    case 'month':
      return bounds(new Date(year, month, 1), new Date(year, month + 1, 0));

    case 'quarter': {
      const first = quarterOf(month) * QUARTER_MONTHS;

      return bounds(
        new Date(year, first, 1),
        new Date(year, first + QUARTER_MONTHS, 0),
      );
    }

    case 'year':
      return bounds(new Date(year, 0, 1), new Date(year, 11, 31));

    default:
      return cursor.custom;
  }
};

export const spanDays = (range: DayRange): number => {
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);

  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;

  return Math.max(1, Math.round((to - from) / DAY_MS));
};

const DAYS_FOR_WEEKS = 45;
const DAYS_FOR_MONTHS = 200;
const DAYS_FOR_YEARS = 1200;

export const grainOf = (cursor: PeriodCursor): Grain => {
  if (cursor.span === 'month') return 'day';
  if (cursor.span === 'quarter') return 'week';
  if (cursor.span === 'year') return 'month';

  const days = spanDays(cursor.custom);

  if (days <= DAYS_FOR_WEEKS) return 'day';
  if (days <= DAYS_FOR_MONTHS) return 'week';

  return days <= DAYS_FOR_YEARS ? 'month' : 'year';
};

export const stepBy = (cursor: PeriodCursor, delta: number): PeriodCursor => {
  const anchor = new Date(cursor.anchor);

  switch (cursor.span) {
    case 'month':
      return {
        ...cursor,
        anchor: new Date(
          anchor.getFullYear(),
          anchor.getMonth() + delta,
          1,
        ).toISOString(),
      };

    case 'quarter':
      return {
        ...cursor,
        anchor: new Date(
          anchor.getFullYear(),
          anchor.getMonth() + delta * QUARTER_MONTHS,
          1,
        ).toISOString(),
      };

    case 'year':
      return {
        ...cursor,
        anchor: new Date(anchor.getFullYear() + delta, 0, 1).toISOString(),
      };

    default: {
      const days = spanDays(cursor.custom);
      const shift = delta * days * DAY_MS;

      return {
        ...cursor,
        custom: {
          from: new Date(Date.parse(cursor.custom.from) + shift).toISOString(),
          to: new Date(Date.parse(cursor.custom.to) + shift).toISOString(),
        },
      };
    }
  }
};

export const atLatest = (cursor: PeriodCursor, today = new Date()): boolean =>
  Date.parse(rangeOf(cursor).to) >= today.getTime();

export const newCursor = (span: Span, today = new Date()): PeriodCursor => ({
  span,
  anchor: today.toISOString(),
  custom: bounds(new Date(today.getFullYear(), today.getMonth(), 1), today),
});

const shortDate = (iso: string, locale: string): string => {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
};

export const labelOf = (cursor: PeriodCursor, locale: string): string => {
  const anchor = new Date(cursor.anchor);

  if (cursor.span === 'quarter')
    return `Q${quarterOf(anchor.getMonth()) + 1} ${anchor.getFullYear()}`;

  if (cursor.span === 'year') return String(anchor.getFullYear());

  if (cursor.span === 'custom')
    return `${shortDate(cursor.custom.from, locale)} — ${shortDate(cursor.custom.to, locale)}`;

  try {
    const month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(
      anchor,
    );

    return `${month} ${String(anchor.getFullYear())}`;
  } catch {
    return cursor.anchor.slice(0, 7);
  }
};

const parseBucket = (bucket: string): Date => {
  const [year = 0, month = 1, day = 1] = bucket.split('-').map(Number);

  return new Date(year, month - 1, day);
};

export const bucketRange = (bucket: string, grain: Grain): DayRange => {
  const start = parseBucket(bucket);

  if (grain === 'year')
    return bounds(start, new Date(start.getFullYear(), 11, 31));

  if (grain === 'month')
    return bounds(
      start,
      new Date(start.getFullYear(), start.getMonth() + 1, 0),
    );

  if (grain === 'week') {
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    return bounds(start, end);
  }

  return bounds(start, start);
};
