import type { DateRange, ExternalAccount } from '@/lib/providers/types';
import type { Backlog } from './backlog';

export type Balances = Readonly<Record<string, number>>;

export const balancesKey = (connectionId: string): string =>
  `bank.balances.${connectionId}`;

export const readBalances = (raw: string | null): Balances => {
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number',
      ),
    );
  } catch {
    return {};
  }
};

export const currentBalances = (
  accounts: readonly ExternalAccount[] | null,
): Balances | null => {
  if (!accounts) return null;

  return Object.fromEntries(
    accounts.flatMap((account) =>
      account.balance === null ? [] : [[account.externalId, account.balance]],
    ),
  );
};

const unchanged = (
  externalId: string,
  current: Balances,
  recorded: Balances,
  backlog: Backlog,
): boolean =>
  !(externalId in backlog) &&
  current[externalId] !== undefined &&
  current[externalId] === recorded[externalId];

export const worthReading = <T extends { externalId: string | null }>(
  accounts: readonly T[],
  current: Balances | null,
  sources: { recorded: Balances; backlog: Backlog },
): T[] => {
  if (!current) return [...accounts];

  return accounts.filter(
    (account) =>
      account.externalId === null ||
      !unchanged(
        account.externalId,
        current,
        sources.recorded,
        sources.backlog,
      ),
  );
};

export const settledBalances = (
  recorded: Balances,
  current: Balances | null,
  read: {
    externalIds: readonly string[];
    left: Readonly<Record<string, DateRange>>;
  },
): Balances => {
  if (!current) return recorded;

  const settled = read.externalIds.flatMap((externalId) => {
    const balance = current[externalId];

    return balance === undefined || externalId in read.left
      ? []
      : [[externalId, balance] as const];
  });

  return { ...recorded, ...Object.fromEntries(settled) };
};

const FULL_READ_MS = 24 * 60 * 60 * 1000;

export const fullReadKey = (connectionId: string): string =>
  `bank.fullReadAt.${connectionId}`;

export const fullReadDue = (last: string | null, now: Date): boolean => {
  const at = last === null ? Number.NaN : Date.parse(last);

  return Number.isNaN(at) || now.getTime() - at >= FULL_READ_MS;
};
