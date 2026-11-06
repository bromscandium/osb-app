import { describe, expect, it } from 'bun:test';

import {
  accountOptions,
  accountSections,
  type AccountRow,
} from '@/features/accounts/domain/options';

const rows: AccountRow[] = [
  {
    id: 'a',
    name: 'Card',
    currency: 'UAH',
    archived: false,
    typeName: 'Bank',
    typeIcon: 'Landmark',
  },
  {
    id: 'b',
    name: 'Wallet',
    currency: 'EUR',
    archived: null,
    icon: 'Wallet',
    color: 'teal',
  },
  {
    id: 'c',
    name: 'Old card',
    currency: 'UAH',
    archived: true,
    typeName: 'Bank',
    typeIcon: 'Landmark',
  },
  {
    id: 'd',
    name: 'Savings',
    currency: 'UAH',
    archived: false,
    typeName: 'Bank',
    typeIcon: 'PiggyBank',
  },
];

describe('accountSections', () => {
  it('groups open accounts by type, untyped ones under the fallback', () => {
    expect(accountSections(rows, 'Other')).toEqual([
      {
        key: 'Bank',
        title: 'Bank',
        icon: 'Landmark',
        data: [
          {
            value: 'a',
            label: 'Card',
            hint: 'UAH',
            icon: 'Landmark',
            color: null,
          },
          {
            value: 'd',
            label: 'Savings',
            hint: 'UAH',
            icon: 'PiggyBank',
            color: null,
          },
        ],
      },
      {
        key: 'Other',
        title: 'Other',
        icon: null,
        data: [
          {
            value: 'b',
            label: 'Wallet',
            hint: 'EUR',
            icon: 'Wallet',
            color: 'teal',
          },
        ],
      },
    ]);
  });

  it('keeps archived accounts when asked', () => {
    const [bank] = accountSections(rows, 'Other', { includeArchived: true });

    expect(bank?.data.map((option) => option.value)).toEqual(['a', 'c', 'd']);
  });

  it('is empty without accounts', () => {
    expect(accountSections([], 'Other')).toEqual([]);
  });
});

describe('accountOptions', () => {
  it('lists open accounts, led by an any-choice when given', () => {
    expect(accountOptions(rows).map((option) => option.value)).toEqual([
      'a',
      'b',
      'd',
    ]);
    expect(
      accountOptions(rows, { anyValue: '', includeArchived: true })[0],
    ).toEqual({ value: '', label: '' });
    expect(
      accountOptions(rows, { anyValue: 'all', anyLabel: 'All' }).length,
    ).toBe(4);
  });
});
