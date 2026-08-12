import type { AccountGroup } from '@/lib/db/schema/account-types';

export const ACCOUNT_GROUPS: AccountGroup[] = [
  'asset',
  'liability',
  'unaccounted',
];

export interface GroupableAccount {
  group: AccountGroup | null;
  typeName: string | null;
  typeIcon?: string | null;
}

export interface AccountSection<Row extends GroupableAccount> {
  key: string;
  title: string;
  icon: string | null;
  group: AccountGroup;
  data: Row[];
}

export const groupByType = <Row extends GroupableAccount>(
  rows: readonly Row[],
  fallbackTitle: (group: AccountGroup) => string,
): AccountSection<Row>[] => {
  const byType = new Map<string, Row[]>();

  for (const group of ACCOUNT_GROUPS) {
    for (const row of rows) {
      if ((row.group ?? 'unaccounted') !== group) continue;

      const key = `${group}:${row.typeName ?? fallbackTitle(group)}`;
      byType.set(key, [...(byType.get(key) ?? []), row]);
    }
  }

  return [...byType.entries()].map(([key, data]) => ({
    key,
    title: key.slice(key.indexOf(':') + 1),
    icon: data[0]?.typeIcon ?? null,
    group: key.slice(0, key.indexOf(':')) as AccountGroup,
    data,
  }));
};

export interface SectionTotal<Row extends GroupableAccount> {
  section: AccountSection<Row>;
  total: number;
}

/**
 * What a whole group of accounts is worth, in one currency. A section holding
 * hryvnia beside euro cannot be added up as written, so each balance goes
 * through its own rate first.
 */
export const withTotals = <Row extends GroupableAccount>(
  sections: readonly AccountSection<Row>[],
  valueOf: (row: Row) => number,
): SectionTotal<Row>[] =>
  sections.map((section) => ({
    section,
    total: section.data.reduce((sum, row) => sum + valueOf(row), 0),
  }));
