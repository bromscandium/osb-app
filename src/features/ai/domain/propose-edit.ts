import { fromMicros, microsFromRaw } from '@/lib/money';

import {
  argNumber,
  argText,
  changed,
  money,
  type Builder,
  type ChangeTone,
} from './proposal-kit';
import { splitTarget } from './propose-split';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const dayArg = (value: string | null): string | null =>
  value && DAY.test(value) ? value : null;

const TONES: Record<string, ChangeTone> = {
  income: 'income',
  transfer: 'transfer',
};

export const toneOf = (type: string): ChangeTone => TONES[type] ?? 'expense';

export const edited: Builder = (call, ledger) => {
  const target = splitTarget(call, ledger.rows);
  if (!target) return null;

  const total = Math.abs(fromMicros(microsFromRaw(target.amount)));
  const amount = argNumber(call, 'amount');

  const after = amount === null ? null : money(amount, target.currency);
  const changes = [
    ...changed('transactions.amount', money(total, target.currency), after, {
      tone: toneOf(target.type),
    }),
    ...changed(
      'transactions.account',
      target.accountName ?? null,
      argText(call, 'account'),
    ),
    ...changed(
      'transactions.category',
      target.categoryName ?? null,
      argText(call, 'category'),
    ),
    ...changed(
      'transactions.date',
      target.occurredAt.slice(0, 10),
      dayArg(argText(call, 'date')),
    ),
  ];
  if (changes.length === 0) return null;

  return {
    title: `${target.itemsLine ?? target.categoryName ?? ''} · ${target.occurredAt.slice(0, 10)}`,
    targets: [target.id],
    changes,
  };
};
