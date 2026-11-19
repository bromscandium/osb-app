import { signedAmount } from '@/features/transactions/domain/draft';
import { createTransaction } from '@/lib/db/repositories/transactions';
import { toMicros } from '@/lib/money';
import { nowIso } from '@/lib/time';

import type { NamedLookups } from './apply-recurring';
import type { Proposal } from './proposal-kit';
import { transferPlan } from './propose-transfer';

export const applyTransfer = async (
  { call }: Proposal,
  lookups: NamedLookups,
): Promise<boolean> => {
  const plan = transferPlan(call, lookups.accounts);
  if (!plan) return false;

  const from = lookups.accounts.find((row) => row.name === plan.from.name);
  const to = lookups.accounts.find((row) => row.name === plan.to.name);
  if (!from || !to) return false;

  const fee = plan.fee === null ? null : toMicros(plan.fee);

  await createTransaction({
    values: {
      type: 'transfer',
      amount: signedAmount('transfer', plan.sent),
      currency: from.currency,
      occurredAt: nowIso(),
      accountId: from.id,
      counterAccountId: to.id,
      categoryId: null,
      note: null,
      counted: true,
      rate: null,
      baseRate: null,
      received: toMicros(plan.received),
      fee,
      feeCurrency: fee === null ? null : plan.feeCurrency,
    },
    itemsLine: null,
    table: lookups.table,
    baseCurrency: lookups.baseCurrency,
  });

  return true;
};
