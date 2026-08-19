import { describe, expect, it } from 'bun:test';

import {
  NEW_CHOICE,
  SKIP_CHOICE,
  accountChoice,
  accountChoiceFrom,
  accountChoiceValue,
  defaultPlan,
  previewGroups,
  typeChoice,
  typeChoiceFrom,
  typeChoiceValue,
  withAccountChoice,
  withTypeChoice,
  type ImportPreview,
} from '@/features/data/domain/import-plan';

const preview: ImportPreview = {
  types: [
    { key: 1, name: 'Cash', group: 'asset' },
    { key: 2, name: 'Piggy bank', group: 'asset' },
  ],
  accounts: [
    { key: 10, name: 'Mono', typeKey: 1, currency: 'UAH', transactions: 12 },
    { key: 11, name: 'Wise', typeKey: 2, currency: 'EUR', transactions: 3 },
  ],
};

const held = {
  accounts: [{ id: 'a1', name: ' mono ', currency: 'UAH' }],
  types: [{ id: 't1', name: 'cash' }],
};

describe('defaultPlan', () => {
  it('matches a type by its canonical name', () => {
    expect(defaultPlan(preview, held.accounts, held.types).types[1]).toEqual({
      kind: 'existing',
      id: 't1',
    });
  });

  it('leaves an unknown type as new', () => {
    expect(defaultPlan(preview, held.accounts, held.types).types[2]).toEqual({
      kind: 'new',
    });
  });

  it('matches an account by name and currency', () => {
    expect(
      defaultPlan(preview, held.accounts, held.types).accounts[10],
    ).toEqual({ kind: 'existing', id: 'a1' });
  });

  it('does not match an account whose currency differs', () => {
    const plan = defaultPlan(
      preview,
      [{ id: 'a2', name: 'Wise', currency: 'USD' }],
      held.types,
    );

    expect(plan.accounts[11]).toEqual({ kind: 'new' });
  });
});

describe('choices', () => {
  it('falls back to new when nothing was chosen', () => {
    expect(accountChoice({ accounts: {}, types: {} }, 10)).toEqual({
      kind: 'new',
    });
    expect(typeChoice({ accounts: {}, types: {} }, 1)).toEqual({ kind: 'new' });
  });

  it('round-trips through its picker value', () => {
    expect(accountChoiceFrom(accountChoiceValue({ kind: 'skip' }))).toEqual({
      kind: 'skip',
    });
    expect(
      accountChoiceFrom(accountChoiceValue({ kind: 'existing', id: 'a1' })),
    ).toEqual({ kind: 'existing', id: 'a1' });
    expect(accountChoiceValue({ kind: 'new' })).toBe(NEW_CHOICE);
    expect(accountChoiceValue({ kind: 'skip' })).toBe(SKIP_CHOICE);
    expect(typeChoiceFrom(typeChoiceValue({ kind: 'new' }))).toEqual({
      kind: 'new',
    });
  });

  it('replaces one choice and keeps the rest', () => {
    const plan = defaultPlan(preview, held.accounts, held.types);
    const next = withTypeChoice(
      withAccountChoice(plan, 11, { kind: 'skip' }),
      2,
      { kind: 'existing', id: 't1' },
    );

    expect(next.accounts[10]).toEqual({ kind: 'existing', id: 'a1' });
    expect(next.accounts[11]).toEqual({ kind: 'skip' });
    expect(next.types[2]).toEqual({ kind: 'existing', id: 't1' });
    expect(plan.accounts[11]).toEqual({ kind: 'new' });
  });
});

describe('previewGroups', () => {
  const preview = {
    types: [
      { key: 1, name: 'Cash', group: 'asset' as const },
      { key: 2, name: 'Cards', group: 'asset' as const },
    ],
    accounts: [
      { key: 10, name: 'Wallet', typeKey: 1, currency: 'UAH', transactions: 3 },
      { key: 11, name: 'Visa', typeKey: 2, currency: 'UAH', transactions: 1 },
      { key: 12, name: 'Lost', typeKey: 9, currency: 'UAH', transactions: 0 },
    ],
  };

  it('holds every account under its own type', () => {
    const groups = previewGroups(preview);

    expect(groups[0]?.type?.name).toBe('Cash');
    expect(groups[0]?.accounts.map((row) => row.name)).toEqual(['Wallet']);
    expect(groups[1]?.accounts.map((row) => row.name)).toEqual(['Visa']);
  });

  it('gathers accounts whose type is gone', () => {
    const groups = previewGroups(preview);

    expect(groups[2]?.type).toBeNull();
    expect(groups[2]?.accounts.map((row) => row.name)).toEqual(['Lost']);
  });

  it('leaves no loose group when every type is there', () => {
    const groups = previewGroups({
      types: preview.types,
      accounts: preview.accounts.slice(0, 2),
    });

    expect(groups).toHaveLength(2);
  });
});

describe('skipping a type', () => {
  it('rides both ways through its value', () => {
    expect(typeChoiceValue({ kind: 'skip' })).toBe(SKIP_CHOICE);
    expect(typeChoiceFrom(SKIP_CHOICE)).toEqual({ kind: 'skip' });
  });
});
