import { eq } from 'drizzle-orm';

import { budgets, db } from '@/lib/db';
import { createBudget, updateBudget } from '@/lib/db/repositories/budgets';
import {
  recategorise,
  setTransactionStatus,
} from '@/lib/db/repositories/transactions';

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

const applyBudget: Applier = async ({ call }, lookups) => {
  const category = categoryNamed(call.category, lookups.categories);
  if (!category || call.amount === null) return false;

  const values = {
    name: category.name,
    categoryId: category.id,
    accountId: null,
    amount: Math.abs(call.amount),
    currency: lookups.baseCurrency,
    period: 'monthly' as const,
    startsOn: `${lookups.today.slice(0, 7)}-01`,
    endsOn: null,
  };

  const [held] = await db
    .select({ id: budgets.id })
    .from(budgets)
    .where(eq(budgets.categoryId, category.id))
    .limit(1);

  if (held) await updateBudget(held.id, values);
  else await createBudget(values);

  return true;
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

const APPLIERS: Partial<Record<Proposal['tool'], Applier>> = {
  postDrafts: applyPosting,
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
