import {
  splitIntoGroup,
  transactionQuery,
} from '@/lib/db/repositories/transactions';
import { microsFromRaw, toMicros } from '@/lib/money';

import type { NamedLookups } from './apply-recurring';
import type { Proposal } from './proposal-kit';
import { partsOf } from './propose-split';

export const applySplit = async (
  { call, targets }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const id = targets?.[0];
  if (!id) return false;

  const [row] = await transactionQuery(id);
  if (!row) return false;

  const categoryOf = (name: string) =>
    lookups.categories.find(
      (category) =>
        category.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )?.id ?? null;

  await splitIntoGroup(id, {
    values: {
      type: row.type,
      amount: microsFromRaw(row.amount),
      currency: row.currency,
      occurredAt: row.occurredAt,
      accountId: row.accountId,
      counterAccountId: row.counterAccountId,
      categoryId: row.categoryId,
      note: row.note,
      counted: row.counted,
      rate: null,
      baseRate: null,
      received: null,
      fee: row.fee === null ? null : microsFromRaw(row.fee),
      feeCurrency: row.feeCurrency,
    },
    itemsLine: row.itemsLine,
    parts: partsOf(call).map((part) => ({
      categoryId: categoryOf(part.category),
      accountId: null,
      amount: toMicros(part.amount),
      note: '',
      income: row.type === 'income',
    })),
    table: lookups.table,
    baseCurrency: lookups.baseCurrency,
  });

  return true;
};
