import { fromMicros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';

import {
  argOneOf,
  argText,
  changed,
  money,
  sameName,
  type Builder,
  type ProposalChange,
} from './proposal-kit';
import type { ToolCall } from './tools';
import { haystack } from './tool-answers';

export const BUDGET_PERIODS = [
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
] as const;

const rolloverKey = (call: ToolCall): string | null => {
  const value = call.args.rollover;
  if (typeof value !== 'boolean') return null;

  return value ? 'ai.changes.carried' : 'ai.changes.notCarried';
};

const periodKey = (call: ToolCall): string | null => {
  const period = argOneOf(call, 'period', BUDGET_PERIODS);

  return period ? `budgets.periods.${period}` : null;
};

const budgetExtras = (call: ToolCall): ProposalChange[] => [
  ...changed('ai.changes.period', null, periodKey(call), { keys: true }),
  ...changed('ai.changes.leftover', null, rolloverKey(call), { keys: true }),
  ...changed('budgets.account', null, argText(call, 'account')),
  ...changed('budgets.startsOn', null, argText(call, 'startsOn')),
  ...changed('budgets.endsOn', null, argText(call, 'endsOn')),
];

export const budgetChange: Builder = (call, ledger, settings) => {
  const { category, amount } = call;
  if (!category) return null;

  const held = ledger.budgets.find((row) => sameName(row.name, category));
  const changes = [
    ...changed(
      'budgets.limit',
      held ? money(held.limit, settings.baseCurrency) : null,
      amount === null ? null : money(amount, settings.baseCurrency),
      { tone: 'expense' },
    ),
    ...budgetExtras(call),
  ];

  return changes.length > 0 ? { title: category, changes } : null;
};

export const recategorised: Builder = (call, ledger) => {
  const { text, category } = call;
  if (!text || !category) return null;

  const wanted = text.toLocaleLowerCase();
  const touched = ledger.rows.filter((row) => haystack(row).includes(wanted));
  if (touched.length === 0) return null;

  return {
    title: text,
    targets: touched.map((row) => row.id),
    changes: [
      {
        label: 'ai.changes.transactions',
        before: null,
        after: String(touched.length),
      },
      { label: 'budgets.category', before: null, after: category },
    ],
  };
};

export const posted: Builder = (call, ledger, settings) => {
  const wanted = (call.text ?? '').toLocaleLowerCase();
  const chosen = ledger.drafts.filter(
    (row) => !wanted || haystack(row).includes(wanted),
  );
  if (chosen.length === 0) return null;

  const total = chosen.reduce(
    (sum, row) => sum + fromMicros(baseAmount(row, settings.baseCurrency)),
    0,
  );

  return {
    title: call.text ?? '',
    targets: chosen.map((row) => row.id),
    changes: [
      {
        label: 'ai.changes.transactions',
        before: null,
        after: String(chosen.length),
      },
      {
        label: 'budgets.amount',
        before: null,
        after: money(total, settings.baseCurrency),
        tone: total >= 0 ? 'income' : 'expense',
      },
    ],
  };
};
