import {
  argNumber,
  argText,
  changed,
  money,
  sameName,
  type Builder,
} from './proposal-kit';
import type { ToolCall } from './tools';

interface Holder {
  name: string;
  currency: string;
}

export interface TransferPlan {
  from: Holder;
  to: Holder;
  sent: number;
  received: number;
  rate: number | null;
  fee: number | null;
  feeCurrency: string;
}

const accountNamed = (
  rows: readonly Holder[],
  name: string | null,
): Holder | undefined =>
  name === null ? undefined : rows.find((row) => sameName(row.name, name));

const receivedOf = (
  call: ToolCall,
  sent: number,
  sameCurrency: boolean,
): { received: number; rate: number | null } | null => {
  const received = argNumber(call, 'received');
  if (received !== null) return { received, rate: received / sent };

  const rate = argNumber(call, 'rate');
  if (rate !== null) return { received: sent * rate, rate };

  return sameCurrency ? { received: sent, rate: null } : null;
};

export const transferPlan = (
  call: ToolCall,
  accounts: readonly Holder[],
): TransferPlan | null => {
  const from = accountNamed(accounts, argText(call, 'from'));
  const to = accountNamed(accounts, argText(call, 'to'));
  const sent = Math.abs(call.amount ?? 0);
  if (!from || !to || from === to || sent === 0) return null;

  const arrival = receivedOf(call, sent, from.currency === to.currency);
  if (!arrival) return null;

  return {
    from,
    to,
    sent,
    ...arrival,
    fee: argNumber(call, 'fee'),
    feeCurrency: argText(call, 'feeCurrency') ?? from.currency,
  };
};

export const transferred: Builder = (call, ledger) => {
  const plan = transferPlan(call, ledger.accounts);
  if (!plan) return null;

  return {
    title: '',
    changes: [
      ...changed(
        'transactions.account',
        null,
        `${plan.from.name} · ${money(plan.sent, plan.from.currency)}`,
        { tone: 'transfer' },
      ),
      ...changed(
        'transactions.counterAccount',
        null,
        `${plan.to.name} · ${money(plan.received, plan.to.currency)}`,
        { tone: 'transfer' },
      ),
      ...changed(
        'transactions.rate',
        null,
        plan.rate === null
          ? null
          : `1 ${plan.from.currency} = ${plan.rate.toFixed(4)} ${plan.to.currency}`,
      ),
      ...changed(
        'transactions.fee',
        null,
        plan.fee === null ? null : money(plan.fee, plan.feeCurrency),
        { tone: 'expense' },
      ),
    ],
  };
};
