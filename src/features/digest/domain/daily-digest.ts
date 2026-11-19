import {
  summariseByCategory,
  type CategoryRow,
} from '@/features/calendar/domain/by-category';
import { microsFromRaw, type Micros } from '@/lib/money';

export const DIGEST_HOUR = 9;
export const DIGEST_SLICES = 3;

export interface DayBounds {
  from: string;
  to: string;
}

export interface DigestSlice {
  key: string;
  name: string;
  color: string | null;
  total: Micros;
}

export interface DigestDue {
  id: string;
  name: string;
  amount: Micros;
  currency: string;
}

export interface DailyDigest {
  spent: Micros;
  slices: DigestSlice[];
  due: DigestDue[];
  drafts: number;
}

export interface DueSource {
  id: string;
  nextRunAt: string | null;
  autoPost: boolean | null;
  template: unknown;
}

interface DueTemplate {
  type?: string;
  amount?: number;
  currency?: string;
  note?: string | null;
}

export const nextDigestAt = (now: Date): Date => {
  const at = new Date(now);
  at.setHours(DIGEST_HOUR, 0, 0, 0);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);

  return at;
};

export const dayAround = (at: Date, shift: number): DayBounds => {
  const from = new Date(at);
  from.setDate(from.getDate() + shift);
  from.setHours(0, 0, 0, 0);

  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  to.setMilliseconds(-1);

  return { from: from.toISOString(), to: to.toISOString() };
};

const within = (iso: string | null, bounds: DayBounds): boolean =>
  iso !== null && iso >= bounds.from && iso <= bounds.to;

export const topSlices = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
  others: string,
): DigestSlice[] => {
  const spent =
    summariseByCategory(rows, baseCurrency, others).find(
      (section) => section.key === 'expense',
    )?.data ?? [];

  const slices = spent.map(({ key, name, color, total }) => ({
    key,
    name,
    color,
    total: microsFromRaw(Math.abs(total)),
  }));

  const rest = slices.slice(DIGEST_SLICES);
  if (rest.length === 0) return slices;

  return [
    ...slices.slice(0, DIGEST_SLICES),
    {
      key: 'others',
      name: others,
      color: null,
      total: microsFromRaw(rest.reduce((sum, slice) => sum + slice.total, 0)),
    },
  ];
};

export const dueWithin = (
  rows: readonly DueSource[],
  bounds: DayBounds,
  untitled: string,
): DigestDue[] =>
  rows.flatMap((row) => {
    const template = (row.template ?? {}) as DueTemplate;
    if (template.type !== 'expense' || !within(row.nextRunAt, bounds)) {
      return [];
    }

    return [
      {
        id: row.id,
        name: template.note || untitled,
        amount: microsFromRaw(Math.abs(template.amount ?? 0)),
        currency: template.currency ?? '',
      },
    ];
  });

export const digestEmpty = (digest: DailyDigest): boolean =>
  digest.slices.length === 0 && digest.due.length === 0 && digest.drafts === 0;

export const spentOf = (slices: readonly DigestSlice[]): Micros =>
  microsFromRaw(slices.reduce((sum, slice) => sum + slice.total, 0));
