import { sameType } from '@/features/accounts/domain/type-names';
import type { AccountGroup } from '@/lib/db/schema/account-types';

export interface PreviewType {
  key: number;
  name: string;
  group: AccountGroup;
}

export interface PreviewAccount {
  key: number;
  name: string;
  typeKey: number;
  currency: string;
  transactions: number;
}

export interface ImportPreview {
  types: PreviewType[];
  accounts: PreviewAccount[];
}

export interface HeldAccount {
  id: string;
  name: string;
  currency: string;
}

export interface HeldType {
  id: string;
  name: string;
}

export type AccountChoice =
  { kind: 'new' } | { kind: 'existing'; id: string } | { kind: 'skip' };

export type TypeChoice =
  { kind: 'new' } | { kind: 'existing'; id: string } | { kind: 'skip' };

export interface ImportPlan {
  accounts: Record<number, AccountChoice>;
  types: Record<number, TypeChoice>;
}

export const NEW_CHOICE = '#new';
export const SKIP_CHOICE = '#skip';

const plainName = (name: string): string => name.trim().toLowerCase();

export const accountChoiceValue = (choice: AccountChoice): string =>
  choice.kind === 'existing'
    ? choice.id
    : choice.kind === 'skip'
      ? SKIP_CHOICE
      : NEW_CHOICE;

export const accountChoiceFrom = (value: string): AccountChoice =>
  value === NEW_CHOICE
    ? { kind: 'new' }
    : value === SKIP_CHOICE
      ? { kind: 'skip' }
      : { kind: 'existing', id: value };

export const typeChoiceValue = (choice: TypeChoice): string =>
  choice.kind === 'existing'
    ? choice.id
    : choice.kind === 'skip'
      ? SKIP_CHOICE
      : NEW_CHOICE;

export const typeChoiceFrom = (value: string): TypeChoice =>
  value === NEW_CHOICE
    ? { kind: 'new' }
    : value === SKIP_CHOICE
      ? { kind: 'skip' }
      : { kind: 'existing', id: value };

export const defaultPlan = (
  preview: ImportPreview,
  heldAccounts: readonly HeldAccount[],
  heldTypes: readonly HeldType[],
): ImportPlan => {
  const plan: ImportPlan = { accounts: {}, types: {} };

  for (const type of preview.types) {
    const mine = heldTypes.find((held) => sameType(held.name, type.name));
    plan.types[type.key] = mine
      ? { kind: 'existing', id: mine.id }
      : { kind: 'new' };
  }

  for (const account of preview.accounts) {
    const mine = heldAccounts.find(
      (held) =>
        plainName(held.name) === plainName(account.name) &&
        held.currency === account.currency,
    );
    plan.accounts[account.key] = mine
      ? { kind: 'existing', id: mine.id }
      : { kind: 'new' };
  }

  return plan;
};

export const accountChoice = (plan: ImportPlan, key: number): AccountChoice =>
  plan.accounts[key] ?? { kind: 'new' };

export const typeChoice = (plan: ImportPlan, key: number): TypeChoice =>
  plan.types[key] ?? { kind: 'new' };

export const withAccountChoice = (
  plan: ImportPlan,
  key: number,
  choice: AccountChoice,
): ImportPlan => ({
  ...plan,
  accounts: { ...plan.accounts, [key]: choice },
});

export const withTypeChoice = (
  plan: ImportPlan,
  key: number,
  choice: TypeChoice,
): ImportPlan => ({ ...plan, types: { ...plan.types, [key]: choice } });

export interface PreviewGroup {
  type: PreviewType | null;
  accounts: PreviewAccount[];
}

export const previewGroups = (preview: ImportPreview): PreviewGroup[] => {
  const groups: PreviewGroup[] = preview.types.map((type) => ({
    type,
    accounts: preview.accounts.filter(
      (account) => account.typeKey === type.key,
    ),
  }));

  const known = new Set(preview.types.map((type) => type.key));
  const loose = preview.accounts.filter(
    (account) => !known.has(account.typeKey),
  );

  return loose.length > 0
    ? [...groups, { type: null, accounts: loose }]
    : groups;
};
