import { describe, expect, it } from 'bun:test';

import {
  buildSnapshot,
  type SnapshotRow,
} from '@/features/widgets/domain/snapshot';
import { fromMicros, toMicros } from '@/lib/money';

const TODAY = new Date(2026, 7, 12, 12, 0, 0);

const row = (overrides: Partial<SnapshotRow> = {}): SnapshotRow => ({
  type: 'expense',
  amount: Number(toMicros(-100)),
  occurredAt: new Date(2026, 7, 12, 9, 0, 0).toISOString(),
  ...overrides,
});

describe('buildSnapshot', () => {
  it('reports spending as a positive figure, however it is stored', () => {
    const snapshot = buildSnapshot(
      Number(toMicros(1000)),
      [row(), row({ amount: Number(toMicros(-50)) })],
      'UAH',
      TODAY,
    );

    expect(fromMicros(snapshot.spentToday)).toBe(150);
  });

  it('counts only today for today', () => {
    const snapshot = buildSnapshot(
      0,
      [row(), row({ occurredAt: new Date(2026, 7, 3, 9, 0, 0).toISOString() })],
      'UAH',
      TODAY,
    );

    expect(fromMicros(snapshot.spentToday)).toBe(100);
    expect(fromMicros(snapshot.spentThisMonth)).toBe(200);
  });

  it('leaves out other months', () => {
    const snapshot = buildSnapshot(
      0,
      [row({ occurredAt: new Date(2026, 6, 31, 9, 0, 0).toISOString() })],
      'UAH',
      TODAY,
    );

    expect(fromMicros(snapshot.spentThisMonth)).toBe(0);
  });

  it('ignores income and transfers when reporting spending', () => {
    const snapshot = buildSnapshot(
      0,
      [
        row({ type: 'income', amount: Number(toMicros(500)) }),
        row({ type: 'transfer', amount: Number(toMicros(-500)) }),
        row(),
      ],
      'UAH',
      TODAY,
    );

    expect(fromMicros(snapshot.spentToday)).toBe(100);
  });
});
