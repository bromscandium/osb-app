import { renameAccount } from '@/lib/db/repositories/accounts';
import {
  createCategory,
  renameCategory,
} from '@/lib/db/repositories/categories';
import {
  createTag,
  renameTag,
  tagTransactions,
} from '@/lib/db/repositories/tags';

import type { NamedLookups } from './apply-recurring';
import { argOneOf, argText, type Proposal } from './proposal-kit';

const named = <T extends { name: string }>(
  rows: readonly T[],
  name: string | null,
): T | undefined => {
  const wanted = name?.toLocaleLowerCase();

  return rows.find((row) => row.name.toLocaleLowerCase() === wanted);
};

export const applyAccountName = async (
  { call }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const account = named(lookups.accounts, argText(call, 'name'));
  const newName = argText(call, 'newName');
  if (!account || !newName) return false;

  await renameAccount(account.id, newName);

  return true;
};

export const applyCategory = async (
  { call }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const name = argText(call, 'name');
  if (!name) return false;

  const held = named(lookups.categories, name);
  const newName = argText(call, 'newName');

  if (held) {
    if (!newName) return false;
    await renameCategory(held.id, newName);

    return true;
  }

  await createCategory({
    name: newName ?? name,
    description: null,
    kind: argOneOf(call, 'kind', ['expense', 'income'] as const) ?? 'expense',
    parentId: null,
    icon: null,
    color: null,
  });

  return true;
};

const tagIdFor = async (
  call: Proposal['call'],
  lookups: NamedLookups,
): Promise<string | null> => {
  const name = argText(call, 'name');
  if (!name) return null;

  const held = named(lookups.tags, name);
  const newName = argText(call, 'newName');

  if (!held)
    return createTag({ name: newName ?? name, color: null, icon: null });

  if (newName) await renameTag(held.id, newName);

  return held.id;
};

export const applyTag = async (
  proposal: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const tagId = await tagIdFor(proposal.call, lookups);
  if (!tagId) return false;

  await tagTransactions(proposal.targets ?? [], tagId);

  return true;
};
