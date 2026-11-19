import { describe, expect, it } from 'bun:test';

import { schedulesOf } from '@/features/ai/domain/panel';

describe('recurring payments the assistant can change', () => {
  it('names each by its note, with account and category names', () => {
    const names = {
      accounts: [{ id: 'a', name: 'Mono' }],
      categories: [{ id: 'c', name: 'Subscriptions' }],
      baseCurrency: 'UAH',
    };

    expect(
      schedulesOf(
        [
          {
            id: 'r1',
            frequency: 'monthly',
            nextRunAt: null,
            template: {
              type: 'expense',
              note: 'Netflix',
              amount: -349_000_000,
              currency: 'UAH',
              accountId: 'a',
              categoryId: 'c',
            },
          },
          {
            id: 'r2',
            frequency: 'weekly',
            nextRunAt: null,
            template: { type: 'income', itemsLine: 'Pay', amount: 5_000_000 },
          },
          { id: 'r3', frequency: 'daily', nextRunAt: null, template: {} },
        ],
        names,
      ),
    ).toEqual([
      {
        id: 'r1',
        name: 'Netflix',
        amount: 349,
        type: 'expense',
        currency: 'UAH',
        frequency: 'monthly',
        accountName: 'Mono',
        categoryName: 'Subscriptions',
      },
      {
        id: 'r2',
        name: 'Pay',
        amount: 5,
        type: 'income',
        currency: 'UAH',
        frequency: 'weekly',
        accountName: null,
        categoryName: null,
      },
      {
        id: 'r3',
        name: 'daily',
        amount: 0,
        type: 'expense',
        currency: 'UAH',
        frequency: 'daily',
        accountName: null,
        categoryName: null,
      },
    ]);
  });
});
