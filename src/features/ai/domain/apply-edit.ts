import { signedAmount } from '@/features/transactions/domain/draft';
import {
  transactionQuery,
  updateTransaction,
} from '@/lib/db/repositories/transactions';
import { microsFromRaw } from '@/lib/money';

import type { NamedLookups } from './apply-recurring';
import { argNumber, argText, type Proposal } from './proposal-kit';
import { dayArg } from './propose-edit';

type HeldRow = NonNullable<
  Awaited<ReturnType<typeof transactionQuery>>[number]
>;

const named = <T extends { name: string }>(
  rows: readonly T[],
  name: string | null,
): T | undefined => {
  const wanted = name?.toLocaleLowerCase();

  return rows.find((row) => row.name.toLocaleLowerCase() === wanted);
};

const amountOf = (call: Proposal['call'], row: HeldRow) => {
  const amount = argNumber(call, 'amount');

  return amount === null
    ? microsFromRaw(row.amount)
    : signedAmount(row.type, amount, row.amount < 0);
};

const occurredOf = (call: Proposal['call'], row: HeldRow): string => {
  const day = dayArg(argText(call, 'date'));

  return day ? `${day}${row.occurredAt.slice(10)}` : row.occurredAt;
};

export const applyEdit = async (
  { call, targets }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const id = targets?.[0];
  if (!id) return false;

  const [row] = await transactionQuery(id);
  if (!row) return false;

  const account = named(lookups.accounts, argText(call, 'account'));
  const category = named(lookups.categories, argText(call, 'category'));

  await updateTransaction(id, {
    values: {
      type: row.type,
      amount: amountOf(call, row),
      currency: row.currency,
      occurredAt: occurredOf(call, row),
      accountId: account?.id ?? row.accountId,
      counterAccountId: row.counterAccountId,
      categoryId: category?.id ?? row.categoryId,
      note: row.note,
      counted: row.counted,
      rate: null,
      baseRate: null,
      received: null,
      fee: row.fee === null ? null : microsFromRaw(row.fee),
      feeCurrency: row.feeCurrency,
    },
    itemsLine: row.itemsLine,
    table: lookups.table,
    baseCurrency: lookups.baseCurrency,
    status: row.status,
  });

  return true;
};
