import { describe, expect, it } from 'bun:test';

import {
  ACCOUNT_GROUPS,
  groupByType,
} from '@/features/accounts/domain/grouping';

const row = (group: 'asset' | 'liability' | null, typeName: string | null) => ({
  group,
  typeName,
});

const fallback = (group: string) => `all ${group}`;

describe('groupByType', () => {
  it('groups nothing into nothing', () => {
    expect(groupByType([], fallback)).toEqual([]);
  });

  it('puts accounts of one type together', () => {
    const sections = groupByType(
      [row('asset', 'Cash'), row('asset', 'Cash'), row('asset', 'Bank')],
      fallback,
    );

    expect(sections).toHaveLength(2);
    expect(sections[0]?.data).toHaveLength(2);
  });

  it('keeps assets before liabilities however the rows arrive', () => {
    const sections = groupByType(
      [row('liability', 'Card'), row('asset', 'Cash')],
      fallback,
    );

    expect(sections.map((section) => section.group)).toEqual([
      'asset',
      'liability',
    ]);
  });

  it('names a section after its type', () => {
    const [section] = groupByType([row('asset', 'Savings')], fallback);

    expect(section?.title).toBe('Savings');
  });

  it('falls back when an account has no type', () => {
    const [section] = groupByType([row('asset', null)], fallback);

    expect(section?.title).toBe('all asset');
  });

  it('treats an account with no group as unaccounted', () => {
    const [section] = groupByType([row(null, 'Loose change')], fallback);

    expect(section?.group).toBe('unaccounted');
  });

  it('knows the three groups a ledger has', () => {
    expect(ACCOUNT_GROUPS).toEqual(['asset', 'liability', 'unaccounted']);
  });
});
