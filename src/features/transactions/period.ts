export const datePeriods = [
  'all',
  'thisMonth',
  'lastMonth',
  'last30',
  'thisYear',
  'custom',
] as const;

export type DatePeriod = (typeof datePeriods)[number];

export interface DateRange {
  from: string | null;
  to: string | null;
}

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

/**
 * Periods are stored as an identifier, not as the dates they currently mean.
 * Storing the dates would freeze "this month" to whichever month it was chosen
 * in, which is exactly the bug a relative period exists to avoid.
 */
export const resolvePeriod = (
  period: DatePeriod,
  today = new Date(),
  custom: DateRange = { from: null, to: null },
): DateRange => {
  switch (period) {
    case 'thisMonth': {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return {
        from: startOfDay(first).toISOString(),
        to: endOfDay(last).toISOString(),
      };
    }

    case 'lastMonth': {
      const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const last = new Date(today.getFullYear(), today.getMonth(), 0);
      return {
        from: startOfDay(first).toISOString(),
        to: endOfDay(last).toISOString(),
      };
    }

    case 'last30': {
      const from = new Date(today);
      from.setDate(today.getDate() - 29);
      return {
        from: startOfDay(from).toISOString(),
        to: endOfDay(today).toISOString(),
      };
    }

    case 'thisYear': {
      const first = new Date(today.getFullYear(), 0, 1);
      const last = new Date(today.getFullYear(), 11, 31);
      return {
        from: startOfDay(first).toISOString(),
        to: endOfDay(last).toISOString(),
      };
    }

    case 'custom':
      return custom;

    default:
      return { from: null, to: null };
  }
};

export const isPeriodActive = (period: DatePeriod): boolean => period !== 'all';
