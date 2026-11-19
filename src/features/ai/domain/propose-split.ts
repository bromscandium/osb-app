import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { fromMicros, microsFromRaw } from '@/lib/money';

import { argText, changed, money, type Builder } from './proposal-kit';
import { haystack } from './tool-answers';
import type { ToolCall } from './tools';

export interface SplitPart {
  category: string;
  amount: number;
}

const CENT = 0.01;

const partOf = (value: unknown): SplitPart | null => {
  if (typeof value !== 'object' || value === null) return null;

  const { category, amount } = value as Record<string, unknown>;

  return typeof category === 'string' &&
    category.trim() &&
    typeof amount === 'number' &&
    amount > 0
    ? { category: category.trim(), amount }
    : null;
};

export const partsOf = (call: ToolCall): SplitPart[] => {
  const held = call.args.parts;
  if (!Array.isArray(held)) return [];

  const parts = held.map(partOf);

  return parts.every((part) => part !== null) ? parts : [];
};

export const splitTarget = (
  call: ToolCall,
  rows: readonly CategoryRow[],
): CategoryRow | undefined => {
  const word = call.text?.toLocaleLowerCase();

  return word ? rows.find((row) => haystack(row).includes(word)) : undefined;
};

export const split: Builder = (call, ledger) => {
  const target = splitTarget(call, ledger.rows);
  const parts = partsOf(call);
  if (!target || parts.length < 2) return null;

  const total = Math.abs(fromMicros(microsFromRaw(target.amount)));
  const sum = parts.reduce((held, part) => held + part.amount, 0);
  if (Math.abs(total - sum) >= CENT) return null;

  const tone = target.type === 'income' ? 'income' : 'expense';

  return {
    title: `${target.itemsLine ?? target.note ?? target.categoryName ?? ''} · ${money(total, target.currency)}`,
    targets: [target.id],
    changes: parts.map((part) => ({
      label: 'transactions.itemsTitle',
      before: null,
      after: `${part.category} · ${money(part.amount, target.currency)}`,
      tone,
    })),
  };
};

export const noted: Builder = (call, ledger) => {
  const target = splitTarget(call, ledger.rows);
  const note = argText(call, 'note');
  if (!target || !note) return null;

  const total = Math.abs(fromMicros(microsFromRaw(target.amount)));

  return {
    title: `${target.itemsLine ?? target.categoryName ?? ''} · ${money(total, target.currency)}`,
    targets: [target.id],
    changes: changed('transactions.note', target.note, note),
  };
};
