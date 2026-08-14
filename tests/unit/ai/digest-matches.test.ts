import { describe, expect, it } from 'bun:test';

import { digestText } from '@/features/ai/domain/answer';
import { buildDigest, wordsOf } from '@/features/ai/domain/digest';
import type { DigestRow } from '@/features/ai/domain/digest';

const row = (overrides: Partial<DigestRow> = {}): DigestRow => ({
  type: 'expense',
  amount: -10_000_000,
  fxRate: 1,
  occurredAt: '2026-08-12T10:00:00.000Z',
  categoryName: 'Food',
  payeeName: null,
  note: null,
  ...overrides,
});

const settings = {
  from: '2026-08-01T00:00:00.000Z',
  to: '2026-08-31T23:59:59.999Z',
  baseCurrency: 'EUR',
  unnamed: 'Other',
};

describe('the words a question asks about', () => {
  it('keeps the ones worth searching for', () => {
    expect(wordsOf('скільки я витратив на піцу')).toContain('піцу');
  });

  it('drops words too short to mean anything', () => {
    expect(wordsOf('how much on pizza')).toEqual(['how', 'much', 'pizza']);
  });

  it('asks for each word once', () => {
    expect(wordsOf('pizza pizza pizza')).toEqual(['pizza']);
  });
});

describe('what the model is given for a question', () => {
  const rows = [
    row({ payeeName: 'Pizza Day', amount: -12_000_000 }),
    row({
      payeeName: "Domino's",
      note: 'pizza with friends',
      amount: -25_000_000,
    }),
    row({ payeeName: 'Silpo', amount: -40_000_000 }),
  ];

  it('finds what the words touch, whichever field holds them', () => {
    const digest = buildDigest(rows, { ...settings, question: 'pizza' });

    expect(digest.matched?.count).toBe(2);
    expect(digest.matched?.total).toBeCloseTo(37, 5);
  });

  it('searches the note as well as the payee', () => {
    const digest = buildDigest(rows, { ...settings, question: 'friends' });

    expect(digest.matched?.count).toBe(1);
  });

  it('does not care about case', () => {
    expect(
      buildDigest(rows, { ...settings, question: 'PIZZA' }).matched?.count,
    ).toBe(2);
  });

  it('matches nothing when nothing was asked', () => {
    const digest = buildDigest(rows, settings);

    expect(digest.matched?.words).toEqual([]);
    expect(digest.matched?.count).toBe(0);
  });

  it('writes the matches into the text the model reads', () => {
    const text = digestText(
      buildDigest(rows, { ...settings, question: 'pizza' }),
    );

    expect(text).toContain('Found 2');
    expect(text).toContain('Pizza Day');
  });

  it('leaves the matching section out when there is no question', () => {
    expect(digestText(buildDigest(rows, settings))).not.toContain('matching');
  });

  it('counts only what falls inside the period', () => {
    const digest = buildDigest(
      [
        ...rows,
        row({ payeeName: 'Pizza Day', occurredAt: '2026-01-01T00:00:00.000Z' }),
      ],
      { ...settings, question: 'pizza' },
    );

    expect(digest.matched?.count).toBe(2);
  });
});
