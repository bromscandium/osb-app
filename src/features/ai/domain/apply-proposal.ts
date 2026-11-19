import {
  recategorise,
  setTransactionNote,
  setTransactionStatus,
} from '@/lib/db/repositories/transactions';
import { argText } from './proposal-kit';

import { applyBudget } from './apply-budget';
import { applyEdit } from './apply-edit';
import { applyLook } from './apply-look';
import { applySplit } from './apply-split';
import { applyTransfer } from './apply-transfer';
import {
  applyAccountName,
  applyCategory as applyCategoryEdit,
  applyTag,
} from './apply-labels';
import {
  applyEditedSchedule,
  applyNewSchedule,
  type NamedLookups,
} from './apply-recurring';
import type { Proposal } from './proposal';

export type ApplyLookups = NamedLookups;

type Applier = (proposal: Proposal, lookups: ApplyLookups) => Promise<boolean>;

const categoryNamed = (
  name: string | null,
  categories: readonly { id: string; name: string }[],
): { id: string; name: string } | null => {
  if (name === null) return null;

  const wanted = name.toLocaleLowerCase();

  return (
    categories.find(
      (category) => category.name.toLocaleLowerCase() === wanted,
    ) ?? null
  );
};

const applyCategory: Applier = async ({ call, targets }, lookups) => {
  const category = categoryNamed(call.category, lookups.categories);
  if (!category || !targets?.length) return false;

  await recategorise(targets, category.id);

  return true;
};

const applyPosting: Applier = async ({ targets }) => {
  if (!targets?.length) return false;

  for (const id of targets) await setTransactionStatus(id, 'accepted');

  return true;
};

const applyNote: Applier = async ({ call, targets }) => {
  const id = targets?.[0];
  const note = argText(call, 'note');
  if (!id || !note) return false;

  await setTransactionNote(id, note);

  return true;
};

const APPLIERS: Partial<Record<Proposal['tool'], Applier>> = {
  addNote: applyNote,
  editTransaction: applyEdit,
  setAppearance: applyLook,
  postDrafts: applyPosting,
  editAccount: applyAccountName,
  editCategory: applyCategoryEdit,
  editTag: applyTag,
  addTransfer: applyTransfer,
  splitItems: applySplit,
  newRecurring: applyNewSchedule,
  editRecurring: applyEditedSchedule,
  setBudget: applyBudget,
  categorise: applyCategory,
};

export const applyProposal = async (
  proposal: Proposal,
  lookups: ApplyLookups,
): Promise<boolean> => {
  const applier = APPLIERS[proposal.tool];
  if (!applier) return false;

  return applier(proposal, lookups).catch(() => false);
};
