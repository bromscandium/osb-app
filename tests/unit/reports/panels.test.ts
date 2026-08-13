import { describe, expect, it } from 'bun:test';

import { barPanels } from '@/features/reports/domain/panels';
import type { Highlights } from '@/features/reports/domain/highlights';
import { microsFromRaw, toMicros } from '@/lib/money';

const entry = (name: string, total: number) => ({
  key: name,
  name,
  icon: null,
  color: null,
  total: toMicros(total),
});

const highlights = (overrides: Partial<Highlights> = {}): Highlights => ({
  spent: toMicros(-100),
  spentBefore: toMicros(-50),
  change: toMicros(-50),
  ratio: 1,
  categories: [entry('Rent', -800)],
  expenses: [entry('Landlord', -800)],
  ...overrides,
});

describe('the panels a report shows', () => {
  it('leaves out a panel with nothing in it', () => {
    const panels = barPanels(highlights({ categories: [], expenses: [] }), []);

    expect(panels).toEqual([]);
  });

  it('measures each panel against its own widest bar', () => {
    const panels = barPanels(
      highlights({
        categories: [entry('Rent', -800), entry('Food', -200)],
        expenses: [entry('Landlord', -50)],
      }),
      [],
    );

    expect(panels[0]?.divisor).toBe(Number(toMicros(800)));
    expect(panels[1]?.divisor).toBe(Number(toMicros(50)));
  });

  it('never divides by nothing', () => {
    const panels = barPanels(
      highlights({ categories: [entry('Nothing', 0)], expenses: [] }),
      [],
    );

    expect(panels[0]?.divisor).toBe(1);
  });

  it('takes spending by category from the expense section only', () => {
    const panels = barPanels(highlights({ categories: [], expenses: [] }), [
      {
        key: 'income',
        data: [
          {
            key: 'salary',
            label: 'Salary',
            name: 'Salary',
            icon: null,
            color: null,
            total: microsFromRaw(900),
          },
        ],
      },
      {
        key: 'expense',
        data: [
          {
            key: 'rent',
            label: 'Rent',
            name: 'Rent',
            icon: null,
            color: null,
            total: microsFromRaw(-800),
          },
        ],
      },
    ] as never);

    expect(panels).toHaveLength(1);
    expect(panels[0]?.entries[0]?.name).toBe('Rent');
  });
});
