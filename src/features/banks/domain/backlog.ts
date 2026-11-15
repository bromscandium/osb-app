import type { DateRange } from '@/lib/providers/types';

export type Backlog = Readonly<Record<string, DateRange>>;

export const backlogKey = (connectionId: string): string =>
  `bank.backlog.${connectionId}`;

const isRange = (value: unknown): value is DateRange =>
  typeof value === 'object' &&
  value !== null &&
  'from' in value &&
  'to' in value &&
  typeof value.from === 'string' &&
  typeof value.to === 'string';

export const readBacklog = (raw: string | null): Backlog => {
  // Stryker disable next-line ConditionalExpression: JSON.parse(null) yields null, which the object guard below turns into the same empty backlog
  if (raw === null) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    // Stryker disable next-line ConditionalExpression,LogicalOperator: a primitive has no range-shaped entries and Object.entries(null) throws into the catch, so both paths still return an empty backlog
    if (typeof parsed !== 'object' || parsed === null) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, DateRange] =>
        isRange(entry[1]),
      ),
    );
  } catch {
    return {};
  }
};

const isEmpty = (range: DateRange): boolean =>
  !(Date.parse(range.from) < Date.parse(range.to));

export const hull = (
  held: DateRange | undefined,
  range: DateRange,
): DateRange | null => {
  const ranges = [held, range].filter(
    (one): one is DateRange => one !== undefined && !isEmpty(one),
  );

  if (ranges.length === 0) return null;

  const froms = ranges.map((one) => Date.parse(one.from));
  const tos = ranges.map((one) => Date.parse(one.to));

  return {
    from: new Date(Math.min(...froms)).toISOString(),
    to: new Date(Math.max(...tos)).toISOString(),
  };
};

export interface Planned<T> {
  account: T;
  externalId: string;
  want: DateRange;
}

export const planReads = <T extends { externalId: string | null }>(
  accounts: readonly T[],
  backlog: Backlog,
  range: DateRange,
): Planned<T>[] =>
  accounts
    .flatMap((account): Planned<T>[] => {
      if (!account.externalId) return [];

      const want = hull(backlog[account.externalId], range);

      return want ? [{ account, externalId: account.externalId, want }] : [];
    })
    .sort((a, b) => Date.parse(a.want.from) - Date.parse(b.want.from));
