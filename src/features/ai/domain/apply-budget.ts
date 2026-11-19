import { eq } from 'drizzle-orm';

import { budgets, db } from '@/lib/db';
import { fromMicros, microsFromRaw } from '@/lib/money';
import {
  createBudget,
  updateBudget,
  type BudgetValues,
} from '@/lib/db/repositories/budgets';

import type { NamedLookups } from './apply-recurring';
import { argOneOf, argText, type Proposal } from './proposal-kit';
import { BUDGET_PERIODS } from './propose-ledger';

type HeldBudget = typeof budgets.$inferSelect;

const named = <T extends { name: string }>(
  rows: readonly T[],
  name: string | null,
): T | undefined => {
  const wanted = name?.toLocaleLowerCase();

  return rows.find((row) => row.name.toLocaleLowerCase() === wanted);
};

const rolloverOf = (call: Proposal['call'], held: HeldBudget | undefined) => {
  const value = call.args.rollover;

  return typeof value === 'boolean' ? value : (held?.rollover ?? undefined);
};

const accountIdOf = (
  call: Proposal['call'],
  lookups: NamedLookups,
  held: HeldBudget | undefined,
): string | null =>
  named(lookups.accounts, argText(call, 'account'))?.id ??
  held?.accountId ??
  null;

const baseOf = (
  category: { id: string; name: string },
  lookups: NamedLookups,
  held: HeldBudget | undefined,
) =>
  held
    ? {
        name: held.name ?? category.name,
        amount: fromMicros(microsFromRaw(held.amount)),
        currency: held.currency,
        period: held.period,
        startsOn: held.startsOn,
        endsOn: held.endsOn,
      }
    : {
        name: category.name,
        amount: null,
        currency: lookups.baseCurrency,
        period: 'monthly' as const,
        startsOn: `${lookups.today.slice(0, 7)}-01`,
        endsOn: null,
      };

const valuesOf = (
  call: Proposal['call'],
  category: { id: string; name: string },
  lookups: NamedLookups,
  held: HeldBudget | undefined,
): BudgetValues | null => {
  const base = baseOf(category, lookups, held);
  const amount = call.amount ?? base.amount;
  if (amount === null) return null;

  return {
    name: base.name,
    categoryId: category.id,
    accountId: accountIdOf(call, lookups, held),
    amount: Math.abs(amount),
    currency: base.currency,
    period: argOneOf(call, 'period', BUDGET_PERIODS) ?? base.period,
    startsOn: argText(call, 'startsOn') ?? base.startsOn,
    endsOn: argText(call, 'endsOn') ?? base.endsOn,
    rollover: rolloverOf(call, held),
  };
};

export const applyBudget = async (
  { call }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const category = named(lookups.categories, call.category);
  if (!category) return false;

  const [held] = await db
    .select()
    .from(budgets)
    .where(eq(budgets.categoryId, category.id))
    .limit(1);

  const values = valuesOf(call, category, lookups, held);
  if (!values) return false;

  if (held) await updateBudget(held.id, values);
  else await createBudget(values);

  return true;
};
