import {
  argNumber,
  argOneOf,
  argText,
  changed,
  money,
  sameName,
  type Builder,
  type ProposalChange,
} from './proposal-kit';
import type { ScheduleRow, ToolSettings } from './tool-answers';
import type { ToolCall } from './tools';

export const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;

const frequencyKey = (frequency: string | null): string | null =>
  frequency ? `recurring.frequencies.${frequency}` : null;

const toneOf = (type: string | null): 'expense' | 'income' =>
  type === 'income' ? 'income' : 'expense';

const NOTHING_HELD = {
  amount: null,
  frequency: null,
  account: null,
  category: null,
};

const priorOf = (held: ScheduleRow | null, currency: string) =>
  held
    ? {
        amount: money(held.amount, currency),
        frequency: frequencyKey(held.frequency),
        account: held.accountName,
        category: held.categoryName,
      }
    : NOTHING_HELD;

const asMoney = (amount: number | null, currency: string): string | null =>
  amount === null ? null : money(amount, currency);

const scheduleChanges = (
  call: ToolCall,
  held: ScheduleRow | null,
  settings: ToolSettings,
): ProposalChange[] => {
  const currency = held?.currency ?? settings.baseCurrency;
  const prior = priorOf(held, currency);
  const type = argOneOf(call, 'type', ['expense', 'income']) ?? held?.type;

  return [
    ...changed(
      'budgets.amount',
      prior.amount,
      asMoney(argNumber(call, 'amount'), currency),
      { tone: toneOf(type ?? null) },
    ),
    ...changed(
      'ai.changes.frequency',
      prior.frequency,
      frequencyKey(argOneOf(call, 'frequency', FREQUENCIES)),
      { keys: true },
    ),
    ...changed('budgets.startsOn', null, argText(call, 'startsOn')),
    ...changed('budgets.account', prior.account, argText(call, 'account')),
    ...changed('budgets.category', prior.category, argText(call, 'category')),
  ];
};

export const newSchedule: Builder = (call, _ledger, settings) => {
  const name = argText(call, 'name');
  if (!name || argNumber(call, 'amount') === null) return null;

  return { title: name, changes: scheduleChanges(call, null, settings) };
};

export const editedSchedule: Builder = (call, ledger, settings) => {
  const name = argText(call, 'name');
  const held = ledger.schedules.find(
    (row) => name !== null && sameName(row.name, name),
  );
  if (!held) return null;

  const changes = scheduleChanges(call, held, settings);
  if (changes.length === 0) return null;

  return { title: held.name, targets: [held.id], changes };
};
