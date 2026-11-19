import { describe, expect, it } from 'bun:test';

import {
  dayAround,
  digestEmpty,
  dueWithin,
  nextDigestAt,
  spentOf,
  topSlices,
} from '@/features/digest/domain/daily-digest';
import { digestLine } from '@/features/digest/domain/digest-line';
import { microsFromRaw } from '@/lib/money';

const local = (y: number, m: number, d: number, h = 0) =>
  new Date(y, m - 1, d, h);

const row = (categoryId: string, amount: number) => ({
  id: `${categoryId}-${amount}`,
  type: 'expense' as const,
  amount: microsFromRaw(-amount),
  currency: 'UAH',
  fxRate: 1,
  occurredAt: local(2026, 11, 18, 12).toISOString(),
  note: null,
  accountId: 'a',
  counterAccountId: null,
  categoryId,
  accountName: 'Cash',
  categoryName: categoryId,
  itemsLine: null,
  tagNames: [],
});

describe('nextDigestAt', () => {
  it('fires this morning before nine', () => {
    expect(nextDigestAt(local(2026, 11, 19, 7))).toEqual(
      local(2026, 11, 19, 9),
    );
  });

  it('fires tomorrow once nine has passed', () => {
    expect(nextDigestAt(local(2026, 11, 19, 9))).toEqual(
      local(2026, 11, 20, 9),
    );
  });
});

describe('dayAround', () => {
  it('names the whole local day before the fire date', () => {
    const day = dayAround(local(2026, 11, 20, 9), -1);

    expect(day.from).toBe(local(2026, 11, 19).toISOString());
    expect(new Date(day.to).getTime()).toBe(local(2026, 11, 20).getTime() - 1);
  });

  it('crosses a month end', () => {
    expect(dayAround(local(2026, 12, 1, 9), -1).from).toBe(
      local(2026, 11, 30).toISOString(),
    );
  });
});

describe('topSlices', () => {
  it('keeps the three largest and folds the rest into others', () => {
    const slices = topSlices(
      [
        row('food', 50),
        row('taxi', 30),
        row('cafe', 20),
        row('gym', 5),
        row('books', 4),
      ],
      'UAH',
      'Others',
    );

    expect(slices.map((slice) => slice.key)).toEqual([
      'food',
      'taxi',
      'cafe',
      'others',
    ]);
    expect(slices[3]?.total).toBe(microsFromRaw(9));
    expect(spentOf(slices)).toBe(microsFromRaw(109));
  });

  it('adds no others slice for three categories or fewer', () => {
    expect(topSlices([row('food', 5)], 'UAH', 'Others')).toHaveLength(1);
  });
});

describe('dueWithin', () => {
  const tomorrow = dayAround(local(2026, 11, 20, 9), 1);

  it('lists only expenses due that day', () => {
    const due = dueWithin(
      [
        {
          id: 'rent',
          nextRunAt: local(2026, 11, 21, 8).toISOString(),
          autoPost: false,
          template: {
            type: 'expense',
            amount: -100,
            currency: 'UAH',
            note: 'Rent',
          },
        },
        {
          id: 'pay',
          nextRunAt: local(2026, 11, 21, 8).toISOString(),
          autoPost: false,
          template: {
            type: 'income',
            amount: 500,
            currency: 'UAH',
            note: 'Pay',
          },
        },
        {
          id: 'late',
          nextRunAt: local(2026, 11, 22, 8).toISOString(),
          autoPost: false,
          template: {
            type: 'expense',
            amount: -1,
            currency: 'UAH',
            note: null,
          },
        },
      ],
      tomorrow,
      'Untitled',
    );

    expect(due).toEqual([
      { id: 'rent', name: 'Rent', amount: microsFromRaw(100), currency: 'UAH' },
    ]);
  });
});

describe('digestEmpty', () => {
  it('is empty with nothing spent, due or waiting', () => {
    expect(
      digestEmpty({ spent: microsFromRaw(0), slices: [], due: [], drafts: 0 }),
    ).toBe(true);
    expect(
      digestEmpty({ spent: microsFromRaw(0), slices: [], due: [], drafts: 1 }),
    ).toBe(false);
  });
});

describe('digestLine', () => {
  const words = {
    yesterday: 'Yesterday',
    tomorrow: 'Tomorrow',
    spent: '₴109',
    drafts: null,
  };

  it('writes one line per part that has something', () => {
    expect(
      digestLine(
        {
          spent: microsFromRaw(109),
          slices: [
            {
              key: 'food',
              name: 'Food',
              color: null,
              total: microsFromRaw(109),
            },
          ],
          due: [
            {
              id: 'rent',
              name: 'Rent',
              amount: microsFromRaw(1),
              currency: 'UAH',
            },
          ],
          drafts: 2,
        },
        { ...words, drafts: '2 drafts' },
      ),
    ).toBe('Yesterday: ₴109 · Food\nTomorrow: Rent\n2 drafts');
  });

  it('leaves out an empty yesterday', () => {
    expect(
      digestLine(
        { spent: microsFromRaw(0), slices: [], due: [], drafts: 1 },
        { ...words, drafts: '1 draft' },
      ),
    ).toBe('1 draft');
  });
});
