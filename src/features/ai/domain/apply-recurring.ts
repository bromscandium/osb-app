import { eq } from 'drizzle-orm';

import { db, recurrences } from '@/lib/db';
import type { RateTable } from '@/features/rates/domain/api';
import {
  createRecurrence,
  templateAmount,
  updateRecurrence,
  type RecurrenceTemplate,
  type RecurrenceValues,
} from '@/lib/db/repositories/recurrences';

import { argNumber, argOneOf, argText, type Proposal } from './proposal-kit';
import { FREQUENCIES } from './propose-recurring';

export interface NamedLookups {
  categories: readonly { id: string; name: string }[];
  accounts: readonly { id: string; name: string; currency: string }[];
  tags: readonly { id: string; name: string }[];
  table: RateTable | null;
  baseCurrency: string;
  today: string;
}

type HeldRow = typeof recurrences.$inferSelect;

const BLANK: RecurrenceTemplate = {
  type: 'expense',
  amount: 0,
  currency: '',
  accountId: '',
  counterAccountId: null,
  categoryId: null,
  itemsLine: null,
  note: null,
};

const SCHEDULE_DEFAULTS = {
  interval: 1,
  autoPost: true,
  remindOn: true,
  remindDays: 1,
  remindHour: 12,
  remindMinute: 0,
};

const named = <T extends { name: string }>(
  rows: readonly T[],
  name: string | null,
): T | undefined => {
  const wanted = name?.toLocaleLowerCase();

  return rows.find((row) => row.name.toLocaleLowerCase() === wanted);
};

const accountFor = (
  call: Proposal['call'],
  lookups: NamedLookups,
  prior: RecurrenceTemplate,
) =>
  named(lookups.accounts, argText(call, 'account')) ??
  lookups.accounts.find((row) => row.id === prior.accountId) ??
  lookups.accounts[0];

const typeFor = (call: Proposal['call'], prior: RecurrenceTemplate) =>
  argOneOf(call, 'type', ['expense', 'income'] as const) ??
  (prior.type === 'income' ? 'income' : 'expense');

const amountFor = (
  call: Proposal['call'],
  prior: RecurrenceTemplate,
  type: 'expense' | 'income',
): number => {
  const amount = argNumber(call, 'amount');

  return amount === null ? prior.amount : templateAmount(amount, type);
};

const templateFrom = (
  call: Proposal['call'],
  lookups: NamedLookups,
  prior: RecurrenceTemplate,
): RecurrenceTemplate | null => {
  const account = accountFor(call, lookups, prior);
  if (!account) return null;

  const type = typeFor(call, prior);
  const category = named(lookups.categories, argText(call, 'category'));

  return {
    ...prior,
    type,
    amount: amountFor(call, prior, type),
    currency: prior.currency || account.currency,
    accountId: account.id,
    categoryId: category?.id ?? prior.categoryId,
    note: argText(call, 'name') ?? prior.note,
  };
};

const valuesFrom = (
  { call }: Proposal,
  lookups: NamedLookups,
  held: HeldRow | null,
): RecurrenceValues | null => {
  const prior = (held?.template as RecurrenceTemplate | undefined) ?? BLANK;
  const template = templateFrom(call, lookups, prior);
  if (!template) return null;

  const base = held ?? { ...SCHEDULE_DEFAULTS, frequency: 'monthly' as const };

  return {
    frequency: argOneOf(call, 'frequency', FREQUENCIES) ?? base.frequency,
    interval: base.interval,
    autoPost: base.autoPost,
    remindOn: base.remindOn,
    remindDays: base.remindDays,
    remindHour: base.remindHour,
    remindMinute: base.remindMinute,
    startsOn: argText(call, 'startsOn') ?? held?.startsOn ?? lookups.today,
    template,
  };
};

export const applyNewSchedule = async (
  proposal: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const values = valuesFrom(proposal, lookups, null);
  if (!values) return false;

  await createRecurrence(values);

  return true;
};

export const applyEditedSchedule = async (
  proposal: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const id = proposal.targets?.[0];
  if (!id) return false;

  const [held] = await db
    .select()
    .from(recurrences)
    .where(eq(recurrences.id, id))
    .limit(1);
  if (!held) return false;

  const values = valuesFrom(proposal, lookups, held);
  if (!values) return false;

  await updateRecurrence(id, values);

  return true;
};
