import { fromMicros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';

import { money, sameName, type Builder } from './proposal-kit';
import { haystack } from './tool-answers';

export const budgetChange: Builder = (call, ledger, settings) => {
  const { category, amount } = call;
  if (!category || amount === null) return null;

  const held = ledger.budgets.find((row) => sameName(row.name, category));

  return {
    title: category,
    changes: [
      {
        label: 'budgets.limit',
        before: held ? money(held.limit, settings.baseCurrency) : null,
        after: money(amount, settings.baseCurrency),
        tone: 'expense',
      },
    ],
  };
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
